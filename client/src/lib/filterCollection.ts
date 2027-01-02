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
// Platform means the one the player chose for the game, as on Gaming DNA, not
// every platform the game is on: "PC" shouldn't list games played on a PS5.
export function filterCollection(
  entries: CollectionEntry[],
  filters: CollectionFilters,
): CollectionEntry[] {
  return entries.filter(
    (entry) =>
      (filters.genre === null || entry.game.genres.includes(filters.genre)) &&
      (filters.platform === null || entry.platform === filters.platform) &&
      (filters.status === null || entry.status === filters.status),
  )
}

export function hasActiveFilters(filters: CollectionFilters): boolean {
  return filters.genre !== null || filters.platform !== null || filters.status !== null
}

// The dropdown options come from the collection itself, so the filters only
// offer choices that can match something: every genre, and the platforms
// games are played on. A choice that's in use stays listed even once nothing
// matches it (say the only PS5 game was just moved to Switch), so the menu
// still shows what's filtering the list instead of jumping to "All".
export function getFilterOptions(entries: CollectionEntry[], active: CollectionFilters = NO_FILTERS) {
  const genres = new Set(entries.flatMap((entry) => entry.game.genres))
  const platforms = new Set(entries.flatMap((entry) => (entry.platform === null ? [] : [entry.platform])))
  if (active.genre !== null) genres.add(active.genre)
  if (active.platform !== null) platforms.add(active.platform)
  return {
    genres: [...genres].sort(),
    platforms: [...platforms].sort(),
  }
}
