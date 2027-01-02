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

  it('filters by the platform each game is played on', () => {
    const result = filterCollection(testCollection, { ...NO_FILTERS, platform: 'Switch' })
    expect(titles(result)).toEqual(['Cozy Farm', 'Dragon Saga'])
  })

  it('leaves out games that are on the platform but played elsewhere, or not set', () => {
    // Sky Raiders and Cozy Farm are on PC, but played on PS5 and Switch.
    expect(filterCollection(testCollection, { ...NO_FILTERS, platform: 'PC' })).toEqual([])
    // Night Run is on PS5, but no platform is chosen for it.
    expect(titles(filterCollection(testCollection, { ...NO_FILTERS, platform: 'PS5' }))).toEqual(['Sky Raiders'])
  })

  it('filters by status', () => {
    const result = filterCollection(testCollection, { ...NO_FILTERS, status: 'dropped' })
    expect(titles(result)).toEqual(['Night Run'])
  })

  it('combines filters so every one must match', () => {
    const result = filterCollection(testCollection, {
      genre: 'Shooter',
      platform: 'PS5',
      status: 'playing',
    })
    // Night Run is a Shooter on PS5 too, but it's dropped (and its platform isn't chosen).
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
  it('lists each genre and chosen platform once, sorted', () => {
    const { genres, platforms } = getFilterOptions(testCollection)
    expect(genres).toEqual(['Action', 'Adventure', 'RPG', 'Shooter', 'Simulation'])
    // Not PC: games are on it, but nobody plays them there.
    expect(platforms).toEqual(['PS5', 'Switch'])
  })

  it('keeps a choice that is in use, even when nothing matches it any more', () => {
    const { platforms } = getFilterOptions(testCollection, { ...NO_FILTERS, platform: 'Xbox' })
    expect(platforms).toEqual(['PS5', 'Switch', 'Xbox'])
  })
})

describe('hasActiveFilters', () => {
  it('is false with no filters and true with any filter', () => {
    expect(hasActiveFilters(NO_FILTERS)).toBe(false)
    expect(hasActiveFilters({ ...NO_FILTERS, platform: 'PC' })).toBe(true)
  })
})
