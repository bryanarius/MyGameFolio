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
  playedOn: string[]
}

// The platforms a game starts on, before you choose: of the platforms it's on,
// the one you play the most games on (ties alphabetical, as in Gaming DNA). If
// you play none of them yet, its only platform when it has just one. Otherwise
// none: there's nothing sensible to guess. The server uses the same rule when
// a signed-in user adds a game (defaultPlatformId in collection/router.ts).
export function defaultPlayedOn(entries: CollectionEntry[], game: Game): string[] {
  const gameCounts = new Map<string, number>()
  for (const entry of entries) {
    for (const name of entry.playedOn) gameCounts.set(name, (gameCounts.get(name) ?? 0) + 1)
  }
  const [favourite] = game.platforms
    .filter((name) => gameCounts.has(name))
    .toSorted((a, b) => gameCounts.get(b)! - gameCounts.get(a)! || a.localeCompare(b))
  if (favourite) return [favourite]
  return game.platforms.length === 1 ? [game.platforms[0]] : []
}

// Changes them all at once, as one save from the Edit Game modal.
export function editEntry(entries: CollectionEntry[], id: string, edits: EntryEdits): CollectionEntry[] {
  if (!isValidRating(edits.rating)) {
    throw new RangeError(`Rating must be a whole number from ${MIN_RATING} to ${MAX_RATING}, or null`)
  }
  const notes = normalizeNotes(edits.notes)
  return entries.map((entry) => {
    if (entry.id !== id) return entry
    // Only the game's own platforms, as the server insists.
    const missing = edits.playedOn.find((name) => !entry.game.platforms.includes(name))
    if (missing !== undefined) throw new RangeError(`${entry.game.title} isn’t on ${missing}`)
    // Each once, sorted, as the server sends them back.
    const playedOn = [...new Set(edits.playedOn)].sort((a, b) => a.localeCompare(b))
    return { ...entry, ...edits, notes, playedOn }
  })
}

// Adds a game as Backlog and unrated, on its default platform (as the server does). A game can only be in a collection once, so
// adding it again changes nothing. The id and date come from the caller, which
// keeps this function pure: the same input always gives the same result.
export function addGame(
  entries: CollectionEntry[],
  game: Game,
  { id, addedAt }: { id: string; addedAt: string },
): CollectionEntry[] {
  if (entries.some((entry) => entry.game.igdbId === game.igdbId)) return entries
  const playedOn = defaultPlayedOn(entries, game)
  return [...entries, { id, game, status: 'backlog', rating: null, notes: null, playedOn, addedAt }]
}

// Leaves out the entry with this id. Like the others, it returns a new array
// and never changes the one passed in.
export function removeEntry(entries: CollectionEntry[], id: string): CollectionEntry[] {
  return entries.filter((entry) => entry.id !== id)
}
