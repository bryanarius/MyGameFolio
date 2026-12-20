import { describe, it, expect } from 'vitest'
import { filterCollection, getFilterOptions, hasActiveFilters, NO_FILTERS } from './filterCollection'
import { sampleCollection } from '../data/sampleCollection'

const titles = (entries: typeof sampleCollection) => entries.map((entry) => entry.game.title)

describe('filterCollection', () => {
  it('returns every entry when no filters are set', () => {
    expect(filterCollection(sampleCollection, NO_FILTERS)).toHaveLength(sampleCollection.length)
  })

  it('filters by genre', () => {
    const result = filterCollection(sampleCollection, { ...NO_FILTERS, genre: 'RPG' })
    expect(titles(result)).toEqual(['The Legend of Zelda: Ocarina of Time'])
  })

  it('filters by platform', () => {
    const result = filterCollection(sampleCollection, { ...NO_FILTERS, platform: 'Switch' })
    expect(titles(result)).toEqual(['Fortnite', 'The Legend of Zelda: Ocarina of Time'])
  })

  it('filters by status', () => {
    const result = filterCollection(sampleCollection, { ...NO_FILTERS, status: 'dropped' })
    expect(titles(result)).toEqual(['007 First Light', 'Grand Theft Auto VI'])
  })

  it('combines filters so every one must match', () => {
    const result = filterCollection(sampleCollection, {
      genre: 'Shooter',
      platform: 'PC',
      status: 'playing',
    })
    expect(titles(result)).toEqual(['Fortnite'])
  })

  it('returns an empty array when nothing matches', () => {
    const result = filterCollection(sampleCollection, { ...NO_FILTERS, genre: 'RPG', status: 'dropped' })
    expect(result).toEqual([])
  })

  it('does not change the original array', () => {
    const before = [...sampleCollection]
    filterCollection(sampleCollection, { ...NO_FILTERS, status: 'backlog' })
    expect(sampleCollection).toEqual(before)
  })
})

describe('getFilterOptions', () => {
  it('lists each genre and platform once, sorted', () => {
    const { genres, platforms } = getFilterOptions(sampleCollection)
    expect(genres).toEqual(['Action', 'Adventure', 'Horror', 'RPG', 'Shooter'])
    expect(platforms).toEqual(['PC', 'PS5', 'Switch', 'Xbox Series X|S'])
  })
})

describe('hasActiveFilters', () => {
  it('is false with no filters and true with any filter', () => {
    expect(hasActiveFilters(NO_FILTERS)).toBe(false)
    expect(hasActiveFilters({ ...NO_FILTERS, platform: 'PC' })).toBe(true)
  })
})
