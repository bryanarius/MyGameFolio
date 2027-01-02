import { describe, it, expect } from 'vitest'
import { wallFallback } from '../data/wallFallback'
import { makeGame } from '../test/fixtures'
import { WALL_SIZE, wallCovers } from './wallCovers'

const fallbackCovers = wallFallback.map(({ coverUrl }) => coverUrl)
// n trending games, each with its own cover: 1.jpg is game 1, and so on.
const trendingGames = (n: number) =>
  Array.from({ length: n }, (_, i) => makeGame({ igdbId: i + 1, coverUrl: `https://example.com/${i + 1}.jpg` }))
const coversOf = (games: ReturnType<typeof trendingGames>) => games.map(({ coverUrl }) => coverUrl)

describe('wallCovers', () => {
  it('waits while the trending games load', () => {
    expect(wallCovers({ status: 'loading' })).toBeNull()
  })

  it('uses the trending covers when there are enough to fill the wall', () => {
    const games = trendingGames(WALL_SIZE)
    expect(wallCovers({ status: 'success', games })).toEqual(coversOf(games))
  })

  it('skips games without a cover, and a game listed twice', () => {
    const games = trendingGames(WALL_SIZE)
    const withExtras = [...games, makeGame({ igdbId: 99, coverUrl: null }), games[0]]
    expect(wallCovers({ status: 'success', games: withExtras })).toEqual(coversOf(games))
  })

  it('uses the saved covers when trending fails', () => {
    expect(wallCovers({ status: 'error', message: 'Could not reach the server.' })).toEqual(fallbackCovers)
  })

  it('uses the saved covers when trending has too few to fill the wall', () => {
    // 19 usable covers: one spot would be empty, so the stand-in is used instead.
    const games = [...trendingGames(WALL_SIZE - 1), makeGame({ igdbId: 99, coverUrl: null })]
    expect(wallCovers({ status: 'success', games })).toEqual(fallbackCovers)
  })
})

describe('wallFallback', () => {
  it('fills the wall with different games', () => {
    expect(wallFallback).toHaveLength(WALL_SIZE)
    expect(new Set(wallFallback.map(({ igdbId }) => igdbId)).size).toBe(WALL_SIZE)
    expect(new Set(fallbackCovers).size).toBe(WALL_SIZE)
  })
})
