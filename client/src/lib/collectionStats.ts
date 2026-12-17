import { PLAY_STATUSES, type CollectionEntry, type PlayStatus } from '../types/collection'

// Counts entries per status. Every status starts at 0, so statuses with no
// games still show up (the stat tiles and tabs always list all four).
export function countByStatus(entries: CollectionEntry[]): Record<PlayStatus, number> {
  const counts = Object.fromEntries(PLAY_STATUSES.map((status) => [status, 0])) as Record<PlayStatus, number>
  for (const entry of entries) {
    counts[entry.status] += 1
  }
  return counts
}
