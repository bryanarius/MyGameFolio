import type { CollectionEntry } from '../types/collection'

export const SORT_OPTIONS = ['added', 'rating', 'title', 'year'] as const

export type SortOption = (typeof SORT_OPTIONS)[number]

export const SORT_LABELS: Record<SortOption, string> = {
  added: 'Recently added',
  rating: 'Highest rated',
  title: 'Title (A–Z)',
  year: 'Newest release',
}

export function isSortOption(value: string): value is SortOption {
  return (SORT_OPTIONS as readonly string[]).includes(value)
}

// Highest first, with missing values (unrated, no release year) always last.
function descendingNullsLast(a: number | null, b: number | null): number {
  if (a === b) return 0
  if (a === null) return 1
  if (b === null) return -1
  return b - a
}

const byTitle = (a: CollectionEntry, b: CollectionEntry) => a.game.title.localeCompare(b.game.title)

// One compare function per option. Each falls back to the title, so ties keep
// a predictable order. addedAt is an ISO date (YYYY-MM-DD), which sorts as text.
const COMPARE: Record<SortOption, (a: CollectionEntry, b: CollectionEntry) => number> = {
  added: (a, b) => b.addedAt.localeCompare(a.addedAt) || byTitle(a, b),
  rating: (a, b) => descendingNullsLast(a.rating, b.rating) || byTitle(a, b),
  title: byTitle,
  year: (a, b) => descendingNullsLast(a.game.releaseYear, b.game.releaseYear) || byTitle(a, b),
}

// toSorted returns a new array, so the collection in state is never reordered.
export function sortCollection(entries: CollectionEntry[], option: SortOption): CollectionEntry[] {
  return entries.toSorted(COMPARE[option])
}
