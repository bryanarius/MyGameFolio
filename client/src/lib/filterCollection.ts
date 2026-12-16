import type { CollectionEntry, PlayStatus } from '../types/collection'

// null means "no filter" for that field.
export interface CollectionFilters {
  genre: string | null
  platform: string | null
  status: PlayStatus | null
}

export const NO_FILTERS: CollectionFilters = { genre: null, platform: null, status: null }

// Pure function: same input, same output, and it never changes `entries`.
// That makes it easy to test, and safe to call on every render.
export function filterCollection(
  entries: CollectionEntry[],
  filters: CollectionFilters,
): CollectionEntry[] {
  return entries.filter(
    (entry) =>
      (filters.genre === null || entry.game.genres.includes(filters.genre)) &&
      (filters.platform === null || entry.game.platforms.includes(filters.platform)) &&
      (filters.status === null || entry.status === filters.status),
  )
}

export function hasActiveFilters(filters: CollectionFilters): boolean {
  return filters.genre !== null || filters.platform !== null || filters.status !== null
}

// The dropdown options come from the collection itself, so the filters
// only ever offer choices that can match something.
export function getFilterOptions(entries: CollectionEntry[]) {
  const genres = new Set(entries.flatMap((entry) => entry.game.genres))
  const platforms = new Set(entries.flatMap((entry) => entry.game.platforms))
  return {
    genres: [...genres].sort(),
    platforms: [...platforms].sort(),
  }
}
