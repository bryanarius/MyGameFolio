import type { Database } from '../db/types.ts'
import type { Game } from '../games/types.ts'

// Matches the client's types (client/src/types/collection.ts) and the CHECK
// constraint on collection_entries.status (last changed in migration 003).
// "retired" is for games with no ending that you've stopped playing.
export const PLAY_STATUSES = ['playing', 'completed', 'backlog', 'dropped', 'retired'] as const
export type PlayStatus = (typeof PLAY_STATUSES)[number]

export interface CollectionEntry {
  id: string
  game: Game
  status: PlayStatus
  rating: number | null
  notes: string | null
  /** The platform you play it on, one of game.platforms; null until you choose. */
  platform: string | null
  addedAt: string
}

interface EntryRow {
  id: string
  status: PlayStatus
  rating: number | null
  notes: string | null
  platform: string | null
  created_at: Date
  igdb_id: number
  title: string
  cover_url: string | null
  release_year: number | null
  genres: string[]
  platforms: string[]
}

// One row per entry, with its game's details joined in. ARRAY(subquery) turns
// the game's genres and platforms into lists, and gives an empty list (not
// null) when there are none. lower() sorts them ignoring capitals: some
// databases put every capital first, so "iOS" came after "Xbox One".
const SELECT_ENTRIES = `
  SELECT entry.id, entry.status, entry.rating, entry.notes, entry.created_at,
         (SELECT name FROM platforms WHERE id = entry.platform_id) AS platform,
         game.igdb_id, game.title, game.cover_url,
         extract(year FROM game.release_date)::int AS release_year,
         ARRAY(
           SELECT genre.name FROM game_genres
           JOIN genres genre ON genre.id = game_genres.genre_id
           WHERE game_genres.game_id = game.id
           ORDER BY lower(genre.name)
         ) AS genres,
         ARRAY(
           SELECT platform.name FROM game_platforms
           JOIN platforms platform ON platform.id = game_platforms.platform_id
           WHERE game_platforms.game_id = game.id
           ORDER BY lower(platform.name)
         ) AS platforms
  FROM collection_entries entry
  JOIN games game ON game.id = entry.game_id`

function toEntry(row: EntryRow): CollectionEntry {
  return {
    id: row.id,
    game: {
      igdbId: row.igdb_id,
      title: row.title,
      coverUrl: row.cover_url,
      releaseYear: row.release_year,
      genres: row.genres,
      platforms: row.platforms,
    },
    status: row.status,
    rating: row.rating,
    notes: row.notes,
    platform: row.platform,
    addedAt: row.created_at.toISOString(),
  }
}

// Every query here takes the user's id and filters on it. That's what keeps
// one person from reading or changing someone else's collection.

export async function listEntries(db: Database, userId: string): Promise<CollectionEntry[]> {
  const { rows } = await db.query<EntryRow>(
    `${SELECT_ENTRIES} WHERE entry.user_id = $1 ORDER BY entry.created_at DESC, entry.id`,
    [userId],
  )
  return rows.map(toEntry)
}

export async function findEntry(db: Database, userId: string, entryId: string): Promise<CollectionEntry | null> {
  const { rows } = await db.query<EntryRow>(`${SELECT_ENTRIES} WHERE entry.user_id = $1 AND entry.id = $2`, [
    userId,
    entryId,
  ])
  return rows[0] ? toEntry(rows[0]) : null
}
