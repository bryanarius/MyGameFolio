import { describe, it, expect } from 'vitest'
import { sampleCollection } from '../data/sampleCollection'
import { makeGame } from '../test/fixtures'
import { wallCovers } from './wallCovers'

const sampleCovers = sampleCollection.map(({ game }) => game.coverUrl)

describe('wallCovers', () => {
  it('waits while the trending games load', () => {
    expect(wallCovers({ status: 'loading' })).toBeNull()
  })

  it('uses the trending covers, skipping games without one', () => {
    const games = [
      makeGame({ igdbId: 1, coverUrl: 'https://example.com/a.jpg' }),
      makeGame({ igdbId: 2, coverUrl: null }),
      makeGame({ igdbId: 3, coverUrl: 'https://example.com/b.jpg' }),
    ]
    expect(wallCovers({ status: 'success', games })).toEqual(['https://example.com/a.jpg', 'https://example.com/b.jpg'])
  })

  it('shows a game only once, even if the list has it twice', () => {
    const games = [
      makeGame({ igdbId: 1, coverUrl: 'https://example.com/a.jpg' }),
      makeGame({ igdbId: 1, coverUrl: 'https://example.com/a.jpg' }),
      makeGame({ igdbId: 2, coverUrl: 'https://example.com/b.jpg' }),
    ]
    expect(wallCovers({ status: 'success', games })).toEqual(['https://example.com/a.jpg', 'https://example.com/b.jpg'])
  })

  it('falls back to the sample covers when trending fails', () => {
    expect(wallCovers({ status: 'error', message: 'Could not reach the server.' })).toEqual(sampleCovers)
  })

  it('falls back to the sample covers when no trending game has a cover', () => {
    const games = [makeGame({ igdbId: 1, coverUrl: null })]
    expect(wallCovers({ status: 'success', games })).toEqual(sampleCovers)
  })
})
