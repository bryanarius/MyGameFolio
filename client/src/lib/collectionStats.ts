import { PLAY_STATUSES, type CollectionEntry, type PlayStatus } from '../types/collection'

// Every stat is calculated from the collection when it's needed, never stored,
// so the numbers can't drift out of sync with the games (see docs/architecture).

// Counts entries per status. Every status starts at 0, so statuses with no
// games still show up (the stat tiles and tabs always list all four).
export function countByStatus(entries: CollectionEntry[]): Record<PlayStatus, number> {
  const counts = Object.fromEntries(PLAY_STATUSES.map((status) => [status, 0])) as Record<PlayStatus, number>
  for (const entry of entries) {
    counts[entry.status] += 1
  }
  return counts
}

// Average of the rated games only: an unrated game isn't a 0.
// Returns null when nothing is rated, so the UI can show "—" instead of NaN.
export function averageRating(entries: CollectionEntry[]): number | null {
  const ratings = entries.flatMap((entry) => (entry.rating === null ? [] : [entry.rating]))
  if (ratings.length === 0) return null
  return ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
}

// The line under the My collection heading: "8 games, average rating 7.5".
// One decimal place, but no ".0" on a whole number ("average rating 8"), and no
// average at all until something is rated.
export function collectionSummary(entries: CollectionEntry[]): string {
  const games = `${entries.length} ${entries.length === 1 ? 'game' : 'games'}`
  const average = averageRating(entries)
  return average === null ? games : `${games}, average rating ${Number(average.toFixed(1))}`
}

// Of the games you've finished with, the share you saw to the end: completed
// out of completed plus dropped, from 0 to 1. Games still being played, not
// started yet, or retired (no ending to reach) don't count either way, so a
// collection of endless games isn't marked down. Null until something is
// completed or dropped.
export function completionRate(entries: CollectionEntry[]): number | null {
  const counts = countByStatus(entries)
  const finishedWith = counts.completed + counts.dropped
  if (finishedWith === 0) return null
  return counts.completed / finishedWith
}

export interface CountedValue {
  name: string
  count: number
}

// A game can have several genres, so one game can count toward more than one.
// Sorted by count (highest first), then by name so ties have a stable order.
function countValues(entries: CollectionEntry[], getValues: (entry: CollectionEntry) => string[]): CountedValue[] {
  const counts = new Map<string, number>()
  for (const entry of entries) {
    for (const value of getValues(entry)) {
      counts.set(value, (counts.get(value) ?? 0) + 1)
    }
  }
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

export function countByGenre(entries: CollectionEntry[]): CountedValue[] {
  return countValues(entries, (entry) => entry.game.genres)
}

// The platforms each game is played on, as the player chose them. Not the
// game's own list from IGDB: most games are also on PC, so that made PC look
// like everyone's main platform. A game played on two platforms counts for
// both; games with none chosen aren't counted.
export function countByPlatform(entries: CollectionEntry[]): CountedValue[] {
  return countValues(entries, (entry) => entry.playedOn)
}

// Highest-rated games first; ties go alphabetically. Unrated games are left out.
// toSorted returns a new array, so the collection itself is never reordered.
export function topRated(entries: CollectionEntry[], limit = 5): CollectionEntry[] {
  return entries
    .filter((entry) => entry.rating !== null)
    .toSorted((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || a.game.title.localeCompare(b.game.title))
    .slice(0, limit)
}
