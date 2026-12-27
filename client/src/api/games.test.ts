import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import type { Game } from '../types/collection'
import { fetchTrending } from './games'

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
