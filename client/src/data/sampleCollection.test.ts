import { describe, it, expect } from 'vitest'
import { sampleCollection } from './sampleCollection'
import { PLAY_STATUSES } from '../types/collection'

// TypeScript checks the shape of the data. These tests check the rules
// TypeScript can't express: rating range, valid status values at runtime,
// and no duplicates.

describe('sampleCollection', () => {
  it('has unique entry ids', () => {
    const ids = sampleCollection.map((entry) => entry.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('never has the same game twice', () => {
    const gameIds = sampleCollection.map((entry) => entry.game.igdbId)
    expect(new Set(gameIds).size).toBe(gameIds.length)
  })

  it('only uses ratings from 1 to 10, or null', () => {
    for (const entry of sampleCollection) {
      if (entry.rating !== null) {
        expect(Number.isInteger(entry.rating)).toBe(true)
        expect(entry.rating).toBeGreaterThanOrEqual(1)
        expect(entry.rating).toBeLessThanOrEqual(10)
      }
    }
  })

  it('only uses the four play statuses', () => {
    for (const entry of sampleCollection) {
      expect(PLAY_STATUSES).toContain(entry.status)
    }
  })
})
