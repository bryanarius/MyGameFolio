import type { CollectionEntry, Game, PlayStatus } from '../types/collection'

export const MIN_RATING = 1
export const MAX_RATING = 10
// Must match the server's limit (server/src/collection/router.ts).
export const MAX_NOTES_LENGTH = 2000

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

// Spaces at either end don't count, and a note that's only spaces is no note:
// the same rule as the server, so the screen shows what will be saved.
export function normalizeNotes(notes: string | null): string | null {
  const trimmed = notes?.trim() ?? ''
  return trimmed === '' ? null : trimmed
}

// Everything the Edit Game modal saves at once.
export interface EntryEdits {
  status: PlayStatus
  rating: number | null
  notes: string | null
}

// Changes all three at once, as one save from the Edit Game modal.
export function editEntry(entries: CollectionEntry[], id: string, edits: EntryEdits): CollectionEntry[] {
  if (!isValidRating(edits.rating)) {
    throw new RangeError(`Rating must be a whole number from ${MIN_RATING} to ${MAX_RATING}, or null`)
  }
  const notes = normalizeNotes(edits.notes)
  return entries.map((entry) => (entry.id === id ? { ...entry, ...edits, notes } : entry))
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
