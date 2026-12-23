import { describe, it, expect } from 'vitest'
import { isSortOption, sortCollection } from './sortCollection'
import { makeEntry } from '../test/fixtures'
import type { CollectionEntry } from '../types/collection'

// The title doubles as the id, so every entry in a test is distinct.
function entry(title: string, values: { rating?: number | null; year?: number | null; addedAt?: string }) {
  return makeEntry({
    id: title,
    rating: values.rating ?? null,
    addedAt: values.addedAt ?? '2026-01-01',
    game: { title, releaseYear: values.year ?? null },
  })
}

const titles = (entries: CollectionEntry[]) => entries.map((e) => e.game.title)

describe('sortCollection', () => {
  it('puts the most recently added first', () => {
    const entries = [
      entry('Old', { addedAt: '2025-12-31' }),
      entry('New', { addedAt: '2026-11-02' }),
      entry('Middle', { addedAt: '2026-02-15' }),
    ]
    expect(titles(sortCollection(entries, 'added'))).toEqual(['New', 'Middle', 'Old'])
  })

  it('sorts by rating as numbers, highest first, with unrated games last', () => {
    const entries = [
      entry('Nine', { rating: 9 }),
      entry('Unrated', { rating: null }),
      entry('One', { rating: 1 }),
      entry('Ten', { rating: 10 }),
    ]
    expect(titles(sortCollection(entries, 'rating'))).toEqual(['Ten', 'Nine', 'One', 'Unrated'])
  })

  it('sorts by title, ignoring upper and lower case', () => {
    const entries = [entry('celeste', {}), entry('Balatro', {}), entry('Doom', {})]
    expect(titles(sortCollection(entries, 'title'))).toEqual(['Balatro', 'celeste', 'Doom'])
  })

  it('sorts by release year, newest first, with unknown years last', () => {
    const entries = [entry('Unknown', { year: null }), entry('1998', { year: 1998 }), entry('2026', { year: 2026 })]
    expect(titles(sortCollection(entries, 'year'))).toEqual(['2026', '1998', 'Unknown'])
  })

  it.each(['added', 'rating', 'year'] as const)('breaks ties by title when sorting by %s', (option) => {
    const same = { rating: 8, year: 2020, addedAt: '2026-01-01' }
    const entries = [entry('Zelda', same), entry('Astro Bot', same)]
    expect(titles(sortCollection(entries, option))).toEqual(['Astro Bot', 'Zelda'])
  })

  it('does not reorder the original array', () => {
    const entries = [entry('Zelda', {}), entry('Astro Bot', {})]
    sortCollection(entries, 'title')
    expect(titles(entries)).toEqual(['Zelda', 'Astro Bot'])
  })
})

describe('isSortOption', () => {
  it('accepts only known options', () => {
    expect(isSortOption('rating')).toBe(true)
    expect(isSortOption('price')).toBe(false)
  })
})
