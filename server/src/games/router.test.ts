import { afterEach, describe, it, expect, vi } from 'vitest'
import request from 'supertest'
import { AppError } from '../errors.ts'
import { testApp } from '../test/testApp.ts'
import type { BrowseGames, Game, GameDetails, SearchGames } from './types.ts'

const celeste: Game = {
  igdbId: 26226,
  title: 'Celeste',
  coverUrl: null,
  releaseYear: 2018,
  genres: ['Platform'],
  platforms: ['Switch'],
}

function setup(search: SearchGames = async () => [celeste], browse: BrowseGames = async () => ({ games: [celeste], total: 1 })) {
  const searchGames = vi.fn(search)
  const browseGames = vi.fn(browse)
  return { searchGames, browseGames, app: testApp({ searchGames, browseGames }) }
}

afterEach(() => {
  vi.restoreAllMocks()
})

const GENRE_ERROR =
  'Genre must be one of: action, adventure, rpg, shooter, fighting, racing, sports, horror, platform, puzzle, ' +
  'strategy, simulation, survival, open-world, hack-and-slash, stealth, sci-fi, fantasy, arcade, music, ' +
  'card-and-board, visual-novel, indie'

describe('GET /api/games/search', () => {
  it('returns the games found for the trimmed search', async () => {
    const { app, searchGames } = setup()

    const response = await request(app).get('/api/games/search').query({ q: '  celeste ' })

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ games: [celeste], page: 1, totalPages: 1, totalResults: 1 })
    expect(searchGames).toHaveBeenCalledWith({ query: 'celeste', genre: null, platforms: [], sort: 'relevance' })
  })

  it('passes on a genre, platforms, and sort', async () => {
    const { app, searchGames } = setup()

    const response = await request(app)
      .get('/api/games/search')
      .query({ q: 'dead', genre: 'horror', platform: 'ps5,pc,ps5', sort: 'newest' })

    expect(response.status).toBe(200)
    expect(searchGames).toHaveBeenCalledWith({ query: 'dead', genre: 'horror', platforms: ['ps5', 'pc'], sort: 'newest' })
  })

  it('browses without search text, trending first unless another sort is asked for', async () => {
    const { app, searchGames, browseGames } = setup()

    await request(app).get('/api/games/search?genre=rpg')
    await request(app).get('/api/games/search?sort=relevance')
    await request(app).get('/api/games/search?sort=rated')

    expect(browseGames.mock.calls.map(([options]) => options)).toEqual([
      { genre: 'rpg', platforms: [], sort: 'trending' },
      { genre: null, platforms: [], sort: 'trending' },
      { genre: null, platforms: [], sort: 'rated' },
    ])
    expect(searchGames).not.toHaveBeenCalled()
  })

  it('asks IGDB for just the page wanted when browsing, and works out the pages from its total', async () => {
    const { app, browseGames } = setup(undefined, async () => ({ games: [celeste], total: 4312 }))

    const response = await request(app).get('/api/games/search?page=3')

    expect(browseGames).toHaveBeenCalledWith(expect.anything(), { offset: 40, limit: 20 })
    expect(response.body).toEqual({ games: [celeste], page: 3, totalPages: 216, totalResults: 4312 })
    // Browsing is the same for everyone, so browsers may keep a page for a while.
    expect(response.headers['cache-control']).toBe('public, max-age=600')
  })

  it.each([
    ['an unknown genre', '?genre=jazz', GENRE_ERROR],
    ['two genres', '?genre=rpg&genre=horror', GENRE_ERROR],
    ['an unknown platform', '?platform=ps5,dreamcast', 'Platforms must be from: ps5, xbox, switch-2, switch, pc'],
    ['an empty platform', '?platform=', 'Platforms must be from: ps5, xbox, switch-2, switch, pc'],
    ['an unknown sort', '?sort=random', 'Sort must be one of: relevance, trending, popular, newest, rated'],
  ])('rejects %s, without calling IGDB', async (_case, queryString, error) => {
    const { app, searchGames } = setup()

    const response = await request(app).get(`/api/games/search${queryString}`)

    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error })
    expect(searchGames).not.toHaveBeenCalled()
  })

  it.each([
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

describe('GET /api/games/:igdbId', () => {
  const celesteDetails: GameDetails = {
    igdbId: 26226,
    title: 'Celeste',
    coverUrl: null,
    releaseDate: '2018-01-25',
    summary: 'Help Madeline survive her inner demons on her journey to the top of Celeste Mountain.',
    genres: [{ id: 8, name: 'Platform' }],
    platforms: [{ id: 130, name: 'Switch', slug: 'switch' }],
    screenshots: ['https://images.igdb.com/igdb/image/upload/t_screenshot_big/sc1.jpg'],
    videos: [{ title: 'Launch Trailer', youtubeId: 'FqBj2IGg6Uw' }],
  }

  it('returns the game’s details, with names only, and lets browsers reuse them for an hour', async () => {
    const findGame = vi.fn(async () => celesteDetails)

    const response = await request(testApp({ findGame })).get('/api/games/26226')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      game: {
        ...celeste,
        releaseDate: '2018-01-25',
        summary: 'Help Madeline survive her inner demons on her journey to the top of Celeste Mountain.',
        screenshots: ['https://images.igdb.com/igdb/image/upload/t_screenshot_big/sc1.jpg'],
        videos: [{ title: 'Launch Trailer', youtubeId: 'FqBj2IGg6Uw' }],
      },
    })
    expect(findGame).toHaveBeenCalledWith(26226)
    expect(response.headers['cache-control']).toBe('public, max-age=3600')
  })

  it('gives a release year of null when IGDB has no release date', async () => {
    const response = await request(testApp({ findGame: async () => ({ ...celesteDetails, releaseDate: null }) })).get(
      '/api/games/26226',
    )

    expect(response.body.game).toMatchObject({ releaseYear: null, releaseDate: null })
  })

  it('answers 404 when IGDB has no such game', async () => {
    const response = await request(testApp({ findGame: async () => null })).get('/api/games/999999999')

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: 'Couldn’t find that game' })
    expect(response.headers['cache-control']).toBeUndefined()
  })

  it.each(['abc', '0', '-5', '12abc', '1e3', '99999999999999999999'])(
    'rejects %s without asking IGDB',
    async (id) => {
      const findGame = vi.fn(async () => celesteDetails)

      const response = await request(testApp({ findGame })).get(`/api/games/${id}`)

      expect(response.status).toBe(400)
      expect(response.body).toEqual({ error: 'Game ids are whole numbers from 1 up' })
      expect(findGame).not.toHaveBeenCalled()
    },
  )

  it('still treats /search and /trending as their own routes', async () => {
    const findGame = vi.fn(async () => celesteDetails)
    const app = testApp({ findGame, trendingGames: async () => [celeste] })

    expect((await request(app).get('/api/games/trending')).body).toEqual({ games: [celeste] })
    expect(findGame).not.toHaveBeenCalled()
  })

  it('passes on IGDB errors with their message', async () => {
    const findGame = async () => {
      throw new AppError(503, 'The game database is busy. Wait a moment and try again.')
    }
    const response = await request(testApp({ findGame })).get('/api/games/26226')

    expect(response.status).toBe(503)
    expect(response.body).toEqual({ error: 'The game database is busy. Wait a moment and try again.' })
  })
})
