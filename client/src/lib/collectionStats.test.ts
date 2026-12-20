import { describe, it, expect } from 'vitest'
import {
  averageRating,
  completionRate,
  countByGenre,
  countByPlatform,
  countByStatus,
  topRated,
} from './collectionStats'
import { sampleCollection } from '../data/sampleCollection'
import type { CollectionEntry } from '../types/collection'

const [base] = sampleCollection

// Builds a small entry with only the fields a test cares about.
function entry(overrides: Partial<CollectionEntry> & { title?: string; genres?: string[]; platforms?: string[] }) {
  const { title, genres, platforms, ...rest } = overrides
  return {
    ...base,
    id: title ?? 'x',
    rating: null,
    ...rest,
    game: {
      ...base.game,
      title: title ?? base.game.title,
      genres: genres ?? base.game.genres,
      platforms: platforms ?? base.game.platforms,
    },
  }
}

const titles = (entries: CollectionEntry[]) => entries.map((e) => e.game.title)

describe('countByStatus', () => {
  it('counts entries in each status', () => {
    // A different count per status, so mixing two statuses up would fail.
    const statuses = ['playing', 'playing', 'playing', 'completed', 'dropped', 'dropped'] as const
    const entries = statuses.map((status, i) => ({ ...base, id: `entry-${i}`, status }))

    expect(countByStatus(entries)).toEqual({ playing: 3, completed: 1, backlog: 0, dropped: 2 })
  })

  it('returns zero for every status when the collection is empty', () => {
    expect(countByStatus([])).toEqual({ playing: 0, completed: 0, backlog: 0, dropped: 0 })
  })
})

describe('averageRating', () => {
  it('averages only the rated games', () => {
    const entries = [entry({ rating: 8 }), entry({ rating: 5 }), entry({ rating: null })]
    expect(averageRating(entries)).toBe(6.5)
  })

  it('matches the sample collection', () => {
    // 8 + 7 + 9 + 5 + 6 + 10 = 45, over 6 rated games
    expect(averageRating(sampleCollection)).toBe(7.5)
  })

  it('is null when nothing is rated', () => {
    expect(averageRating([entry({ rating: null })])).toBeNull()
    expect(averageRating([])).toBeNull()
  })
})

describe('completionRate', () => {
  it('is the share of games that are completed', () => {
    const entries = [entry({ status: 'completed' }), entry({ status: 'playing' }), entry({ status: 'backlog' }), entry({ status: 'completed' })]
    expect(completionRate(entries)).toBe(0.5)
  })

  it('is null for an empty collection', () => {
    expect(completionRate([])).toBeNull()
  })
})

describe('countByGenre and countByPlatform', () => {
  it('counts a game once for each of its genres, most common first', () => {
    const entries = [
      entry({ title: 'A', genres: ['RPG', 'Action'] }),
      entry({ title: 'B', genres: ['Action'] }),
      entry({ title: 'C', genres: ['Puzzle'] }),
    ]
    expect(countByGenre(entries)).toEqual([
      { name: 'Action', count: 2 },
      { name: 'Puzzle', count: 1 },
      { name: 'RPG', count: 1 },
    ])
  })

  it('breaks ties alphabetically', () => {
    const entries = [entry({ platforms: ['Xbox'] }), entry({ platforms: ['PC'] })]
    expect(countByPlatform(entries).map((p) => p.name)).toEqual(['PC', 'Xbox'])
  })

  it('matches the sample collection', () => {
    expect(countByPlatform(sampleCollection)).toEqual([
      { name: 'PS5', count: 7 },
      { name: 'Xbox Series X|S', count: 6 },
      { name: 'PC', count: 5 },
      { name: 'Switch', count: 2 },
    ])
  })

  it('returns an empty list for an empty collection or games with no genres', () => {
    expect(countByGenre([])).toEqual([])
    expect(countByGenre([entry({ genres: [] })])).toEqual([])
  })
})

describe('topRated', () => {
  it('lists rated games from highest to lowest, ties alphabetically', () => {
    const entries = [
      entry({ title: 'Low', rating: 3 }),
      entry({ title: 'Zeta', rating: 9 }),
      entry({ title: 'Unrated', rating: null }),
      entry({ title: 'Alpha', rating: 9 }),
    ]
    expect(titles(topRated(entries))).toEqual(['Alpha', 'Zeta', 'Low'])
  })

  it('stops at the limit', () => {
    expect(titles(topRated(sampleCollection, 3))).toEqual([
      'The Legend of Zelda: Ocarina of Time',
      'Marvel Rivals',
      'Resident Evil Requiem',
    ])
  })

  it('does not reorder the original collection', () => {
    const before = titles(sampleCollection)
    topRated(sampleCollection)
    expect(titles(sampleCollection)).toEqual(before)
  })
})
