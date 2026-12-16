import type { CollectionEntry, PlayStatus } from '../types/collection'

export const MIN_RATING = 1
export const MAX_RATING = 10

export function isValidRating(rating: number | null): boolean {
  return rating === null || (Number.isInteger(rating) && rating >= MIN_RATING && rating <= MAX_RATING)
}

// Immutable updates: each function returns a NEW array with a NEW object for
// the changed entry. Every other entry keeps its original object, and the
// array passed in is never modified. React compares by reference, so a new
// array is what tells it the state changed and it needs to re-render.

export function updateRating(
  entries: CollectionEntry[],
  id: string,
  rating: number | null,
): CollectionEntry[] {
  if (!isValidRating(rating)) {
    throw new RangeError(`Rating must be a whole number from ${MIN_RATING} to ${MAX_RATING}, or null`)
  }
  return entries.map((entry) => (entry.id === id ? { ...entry, rating } : entry))
}

export function updateStatus(
  entries: CollectionEntry[],
  id: string,
  status: PlayStatus,
): CollectionEntry[] {
  return entries.map((entry) => (entry.id === id ? { ...entry, status } : entry))
}
