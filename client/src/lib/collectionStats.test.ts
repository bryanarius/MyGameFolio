import { describe, it, expect } from 'vitest'
import { countByStatus } from './collectionStats'
import { sampleCollection } from '../data/sampleCollection'

describe('countByStatus', () => {
  it('counts entries in each status', () => {
    // A different count per status, so mixing two statuses up would fail.
    const [entry] = sampleCollection
    const statuses = ['playing', 'playing', 'playing', 'completed', 'dropped', 'dropped'] as const
    const entries = statuses.map((status, i) => ({ ...entry, id: `entry-${i}`, status }))

    expect(countByStatus(entries)).toEqual({ playing: 3, completed: 1, backlog: 0, dropped: 2 })
  })

  it('returns zero for every status when the collection is empty', () => {
    expect(countByStatus([])).toEqual({ playing: 0, completed: 0, backlog: 0, dropped: 0 })
  })
})
