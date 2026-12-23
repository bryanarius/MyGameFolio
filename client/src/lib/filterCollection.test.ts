import { describe, it, expect } from 'vitest'
import { filterCollection, getFilterOptions, hasActiveFilters, NO_FILTERS } from './filterCollection'
import { testCollection } from '../test/fixtures'

const titles = (entries: typeof testCollection) => entries.map((entry) => entry.game.title)

describe('filterCollection', () => {
  it('returns every entry when no filters are set', () => {
    expect(filterCollection(testCollection, NO_FILTERS)).toHaveLength(testCollection.length)
  })

  it('filters by genre', () => {
    const result = filterCollection(testCollection, { ...NO_FILTERS, genre: 'RPG' })
    expect(titles(result)).toEqual(['Dragon Saga'])
  })

  it('filters by platform', () => {
    const result = filterCollection(testCollection, { ...NO_FILTERS, platform: 'Switch' })
    expect(titles(result)).toEqual(['Cozy Farm', 'Dragon Saga'])
  })

  it('filters by status', () => {
    const result = filterCollection(testCollection, { ...NO_FILTERS, status: 'dropped' })
    expect(titles(result)).toEqual(['Night Run'])
  })

  it('combines filters so every one must match', () => {
    const result = filterCollection(testCollection, {
      genre: 'Shooter',
      platform: 'PC',
      status: 'playing',
    })
    // Night Run is a Shooter too, but it's on PS5 and dropped.
    expect(titles(result)).toEqual(['Sky Raiders'])
  })

  it('returns an empty array when nothing matches', () => {
    const result = filterCollection(testCollection, { ...NO_FILTERS, genre: 'RPG', status: 'dropped' })
    expect(result).toEqual([])
  })

  it('does not change the original array', () => {
    const before = [...testCollection]
    filterCollection(testCollection, { ...NO_FILTERS, status: 'backlog' })
    expect(testCollection).toEqual(before)
  })
})

describe('getFilterOptions', () => {
  it('lists each genre and platform once, sorted', () => {
    const { genres, platforms } = getFilterOptions(testCollection)
    expect(genres).toEqual(['Action', 'Adventure', 'RPG', 'Shooter', 'Simulation'])
    expect(platforms).toEqual(['PC', 'PS5', 'Switch'])
  })
})

describe('hasActiveFilters', () => {
  it('is false with no filters and true with any filter', () => {
    expect(hasActiveFilters(NO_FILTERS)).toBe(false)
    expect(hasActiveFilters({ ...NO_FILTERS, platform: 'PC' })).toBe(true)
  })
})
