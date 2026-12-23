import type { CollectionEntry, Game, PlayStatus } from '../types/collection'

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

// Adds a game as Backlog and unrated. A game can only be in a collection once, so
// adding it again changes nothing. The id and date come from the caller, which
// keeps this function pure: the same input always gives the same result.
export function addGame(
  entries: CollectionEntry[],
  game: Game,
  { id, addedAt }: { id: string; addedAt: string },
): CollectionEntry[] {
  if (entries.some((entry) => entry.game.igdbId === game.igdbId)) return entries
  return [...entries, { id, game, status: 'backlog', rating: null, notes: null, addedAt }]
}

// Leaves out the entry with this id. Like the others, it returns a new array
// and never changes the one passed in.
export function removeEntry(entries: CollectionEntry[], id: string): CollectionEntry[] {
  return entries.filter((entry) => entry.id !== id)
}
