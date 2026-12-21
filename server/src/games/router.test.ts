import { afterEach, describe, it, expect, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../app.ts'
import { AppError } from '../errors.ts'
import { unusedDatabase } from '../test/unusedDatabase.ts'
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
  return { searchGames, app: createApp({ searchGames, db: unusedDatabase }) }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('GET /api/games/search', () => {
  it('returns the games found for the trimmed search', async () => {
    const { app, searchGames } = setup()

    const response = await request(app).get('/api/games/search').query({ q: '  celeste ' })

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ games: [celeste] })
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
})
