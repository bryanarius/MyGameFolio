import { afterEach, describe, it, expect, vi } from 'vitest'
import request from 'supertest'
import { AppError } from '../errors.ts'
import { testApp } from '../test/testApp.ts'
import type { Game, SearchGames } from './types.ts'

const celeste: Game = {
  igdbId: 26226,
  title: 'Celeste',
  coverUrl: null,
  releaseYear: 2018,
  genres: ['Platform'],
  platforms: ['Switch'],
}

function setup(search: SearchGames = async () => [celeste]) {
  const searchGames = vi.fn(search)
  return { searchGames, app: testApp({ searchGames }) }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('GET /api/games/search', () => {
  it('returns the games found for the trimmed search', async () => {
    const { app, searchGames } = setup()

    const response = await request(app).get('/api/games/search').query({ q: '  celeste ' })

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ games: [celeste], page: 1, totalPages: 1, totalResults: 1 })
    expect(searchGames).toHaveBeenCalledWith('celeste')
  })

  it.each([
    ['missing', ''],
    ['only spaces', '?q=%20%20%20'],
    ['too short', '?q=a'],
    ['too long', `?q=${'a'.repeat(101)}`],
    ['repeated', '?q=mario&q=zelda'],
  ])('rejects a search that is %s, without calling IGDB', async (_case, queryString) => {
    const { app, searchGames } = setup()

    const response = await request(app).get(`/api/games/search${queryString}`)

    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: 'Search must be 2 to 100 characters' })
    expect(searchGames).not.toHaveBeenCalled()
  })

  it('passes on the status and message when IGDB fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { app } = setup(async () => {
      throw new AppError(502, 'Game search is unavailable right now.')
    })

    const response = await request(app).get('/api/games/search?q=celeste')

    expect(response.status).toBe(502)
    expect(response.body).toEqual({ error: 'Game search is unavailable right now.' })
  })

  describe('pages', () => {
    // 45 results: two full pages of 20 and a last page of 5.
    const many: Game[] = Array.from({ length: 45 }, (_, i) => ({ ...celeste, igdbId: i + 1, title: `Game ${i + 1}` }))
    const titlesOn = async (query: string) => {
      const { app } = setup(async () => many)
      const response = await request(app).get(`/api/games/search?q=game${query}`)
      return { ...response.body, games: response.body.games.map((game: Game) => game.title) }
    }

    it('returns the first 20 by default, with the totals', async () => {
      const body = await titlesOn('')

      expect(body.games).toHaveLength(20)
      expect(body.games[0]).toBe('Game 1')
      expect(body).toMatchObject({ page: 1, totalPages: 3, totalResults: 45 })
    })

    it('returns the requested page, keeping the ranked order', async () => {
      expect((await titlesOn('&page=2')).games.slice(0, 2)).toEqual(['Game 21', 'Game 22'])
      expect((await titlesOn('&page=3')).games).toEqual(['Game 41', 'Game 42', 'Game 43', 'Game 44', 'Game 45'])
    })

    it('returns an empty page past the end', async () => {
      expect(await titlesOn('&page=4')).toMatchObject({ games: [], page: 4, totalPages: 3 })
    })

    it.each(['0', '-1', '1.5', 'two'])('rejects page=%s', async (page) => {
      const { app } = setup()
      const response = await request(app).get(`/api/games/search?q=celeste&page=${page}`)

      expect(response.status).toBe(400)
      expect(response.body).toEqual({ error: 'Page must be a whole number from 1 up' })
    })
  })
})

describe('GET /api/games/trending', () => {
  it('returns the trending games, and lets browsers reuse them for 10 minutes', async () => {
    const response = await request(testApp({ trendingGames: async () => [celeste] })).get('/api/games/trending')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ games: [celeste] })
    expect(response.headers['cache-control']).toBe('public, max-age=600')
  })

  it('passes on IGDB errors with their message', async () => {
    const trendingGames = async () => {
      throw new AppError(503, 'The game database is busy. Wait a moment and try again.')
    }
    const response = await request(testApp({ trendingGames })).get('/api/games/trending')

    expect(response.status).toBe(503)
    expect(response.body).toEqual({ error: 'The game database is busy. Wait a moment and try again.' })
    // An error must not be cached, or browsers would keep showing it. The header
    // is set only after trendingGames() succeeds, so an error has none.
    expect(response.headers['cache-control']).toBeUndefined()
  })
})
