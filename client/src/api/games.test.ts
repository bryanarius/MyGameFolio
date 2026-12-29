import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import type { Game } from '../types/collection'
import { fetchGame, fetchTrending } from './games'

const celeste: Game = {
  igdbId: 26226,
  title: 'Celeste',
  coverUrl: null,
  releaseYear: 2018,
  genres: ['Platform'],
  platforms: ['Switch'],
}

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchTrending', () => {
  it('returns the games the server sends', async () => {
    fetchMock.mockResolvedValue(Response.json({ games: [celeste] }))

    await expect(fetchTrending()).resolves.toEqual([celeste])
    expect(fetchMock).toHaveBeenCalledWith('/api/games/trending', { signal: undefined })
  })

  it('passes on the server’s error message', async () => {
    fetchMock.mockResolvedValue(Response.json({ error: 'The game database is unavailable right now.' }, { status: 502 }))

    await expect(fetchTrending()).rejects.toThrow('The game database is unavailable right now.')
  })

  it('explains a server that can’t be reached', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(fetchTrending()).rejects.toThrow('Couldn’t load trending games. Try again in a moment.')
  })

  it('explains an answer that isn’t JSON, such as a hosting error page', async () => {
    fetchMock.mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }))

    await expect(fetchTrending()).rejects.toThrow('Couldn’t load trending games. Try again in a moment.')
  })
})

describe('fetchGame', () => {
  it('returns the game the server sends', async () => {
    const game = { ...celeste, releaseDate: '2018-01-25', summary: 'A climb.' }
    fetchMock.mockResolvedValue(Response.json({ game }))

    await expect(fetchGame(26226)).resolves.toEqual(game)
    expect(fetchMock).toHaveBeenCalledWith('/api/games/26226', { signal: undefined })
  })

  it('returns null when there’s no such game', async () => {
    fetchMock.mockResolvedValue(Response.json({ error: 'Couldn’t find that game' }, { status: 404 }))

    await expect(fetchGame(999999999)).resolves.toBeNull()
  })

  it('passes on the server’s error message for other failures', async () => {
    fetchMock.mockResolvedValue(Response.json({ error: 'The game database is unavailable right now.' }, { status: 502 }))

    await expect(fetchGame(26226)).rejects.toThrow('The game database is unavailable right now.')
  })

  it('explains a server that can’t be reached', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(fetchGame(26226)).rejects.toThrow('Couldn’t load this game. Check your connection and try again.')
  })
})
