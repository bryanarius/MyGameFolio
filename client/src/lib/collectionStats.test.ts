import { describe, it, expect } from 'vitest'
import {
  averageRating,
  collectionSummary,
  completionRate,
  countByGenre,
  countByPlatform,
  countByStatus,
  topRated,
} from './collectionStats'
import { makeEntry, type EntryOverrides } from '../test/fixtures'
import type { CollectionEntry } from '../types/collection'

// A shorter way to write the game fields these tests use. Only the ones given
// are passed on, so the rest keep makeGame's defaults.
function entry({ title, genres, platforms, ...rest }: Omit<EntryOverrides, 'game'> & { title?: string; genres?: string[]; platforms?: string[] }) {
  return makeEntry({
    id: title,
    ...rest,
    game: { ...(title && { title }), ...(genres && { genres }), ...(platforms && { platforms }) },
  })
}

const titles = (entries: CollectionEntry[]) => entries.map((e) => e.game.title)

describe('countByStatus', () => {
  it('counts entries in each status', () => {
    // A different count per status, so mixing two statuses up would fail.
    const statuses = ['playing', 'playing', 'playing', 'completed', 'dropped', 'dropped', 'retired', 'retired', 'retired', 'retired'] as const
    const entries = statuses.map((status, i) => makeEntry({ id: `entry-${i}`, status }))

    expect(countByStatus(entries)).toEqual({ playing: 3, completed: 1, backlog: 0, dropped: 2, retired: 4 })
  })

  it('returns zero for every status when the collection is empty', () => {
    expect(countByStatus([])).toEqual({ playing: 0, completed: 0, backlog: 0, dropped: 0, retired: 0 })
  })
})

describe('averageRating', () => {
  it('averages only the rated games', () => {
    const entries = [entry({ rating: 8 }), entry({ rating: 5 }), entry({ rating: null })]
    expect(averageRating(entries)).toBe(6.5)
  })

  it('is null when nothing is rated', () => {
    expect(averageRating([entry({ rating: null })])).toBeNull()
    expect(averageRating([])).toBeNull()
  })
})

describe('collectionSummary', () => {
  const rated = (id: string, rating: number | null) => makeEntry({ id, rating })

  it('gives the count and the average rounded to one decimal place', () => {
    // 7, 8 and 8 average 7.666…, shown as 7.7.
    expect(collectionSummary([rated('a', 7), rated('b', 8), rated('c', 8)])).toBe('3 games, average rating 7.7')
  })

  it('drops the .0 from a whole-number average', () => {
    expect(collectionSummary([rated('a', 7), rated('b', 9)])).toBe('2 games, average rating 8')
  })

  it('says "game" for one, and leaves out the average when nothing is rated', () => {
    expect(collectionSummary([rated('a', null)])).toBe('1 game')
    expect(collectionSummary([])).toBe('0 games')
  })
})

describe('completionRate', () => {
  it('is completed out of completed plus dropped', () => {
    const entries = [entry({ status: 'completed' }), entry({ status: 'dropped' }), entry({ status: 'completed' }), entry({ status: 'completed' })]
    expect(completionRate(entries)).toBe(0.75)
  })

  it('leaves out games that are playing, in the backlog, or retired', () => {
    const entries = [
      entry({ status: 'completed' }),
      entry({ status: 'dropped' }),
      entry({ status: 'playing' }),
      entry({ status: 'backlog' }),
      entry({ status: 'retired' }),
    ]
    expect(completionRate(entries)).toBe(0.5)
  })

  it('is null until a game is completed or dropped', () => {
    expect(completionRate([])).toBeNull()
    expect(completionRate([entry({ status: 'playing' }), entry({ status: 'retired' })])).toBeNull()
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
    const entries = [
      entry({ title: 'A', platforms: ['Xbox', 'PC'], playedOn: ['Xbox'] }),
      entry({ title: 'B', platforms: ['Xbox', 'PC'], playedOn: ['PC'] }),
    ]
    expect(countByPlatform(entries).map((p) => p.name)).toEqual(['PC', 'Xbox'])
  })

  it('counts the platforms chosen for each game, not every platform the game is on', () => {
    const entries = [
      entry({ title: 'A', platforms: ['PS5', 'PC'], playedOn: ['PS5'] }),
      entry({ title: 'B', platforms: ['PS5', 'PC'], playedOn: ['PS5'] }),
      // No platform chosen: left out, rather than counted on PS5 and PC.
      entry({ title: 'C', platforms: ['PS5', 'PC'], playedOn: [] }),
    ]
    expect(countByPlatform(entries)).toEqual([{ name: 'PS5', count: 2 }])
  })

  it('counts a game played on two platforms for both', () => {
    const entries = [
      entry({ title: 'A', platforms: ['PS5', 'Switch'], playedOn: ['PS5', 'Switch'] }),
      entry({ title: 'B', platforms: ['PS5'], playedOn: ['PS5'] }),
    ]
    expect(countByPlatform(entries)).toEqual([
      { name: 'PS5', count: 2 },
      { name: 'Switch', count: 1 },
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
    const entries = [7, 10, 5, 9].map((rating) => entry({ title: `Rated ${rating}`, rating }))
    expect(titles(topRated(entries, 3))).toEqual(['Rated 10', 'Rated 9', 'Rated 7'])
  })

  it('does not reorder the original collection', () => {
    const entries = [entry({ title: 'Low', rating: 3 }), entry({ title: 'High', rating: 9 })]
    topRated(entries)
    expect(titles(entries)).toEqual(['Low', 'High'])
  })
})
