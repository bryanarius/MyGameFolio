import type { Database } from '../db/types.ts'
import type { GameDetails } from '../games/types.ts'

// Saves a game from IGDB into the shared tables and returns its id in our games
// table. Every statement is an "upsert" (insert, or update if it's already
// there), so it's safe to run again for the same game: when two people add it,
// or when a step failed partway last time. Adding a game always fetches it from
// IGDB again, so each add also refreshes the stored details.
export async function saveGame(db: Database, game: GameDetails): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    `INSERT INTO games (igdb_id, title, release_date, cover_url, summary)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (igdb_id) DO UPDATE
       SET title = EXCLUDED.title,
           release_date = EXCLUDED.release_date,
           cover_url = EXCLUDED.cover_url,
           summary = EXCLUDED.summary,
           updated_at = now()
     RETURNING id`,
    [game.igdbId, game.title, game.releaseDate, game.coverUrl, game.summary],
  )
  const gameId = rows[0]!.id

  // unnest turns lists into rows, so each table takes one query however many
  // genres or platforms the game has. EXCLUDED is the row that was about to be inserted.
  await db.query(
    `INSERT INTO genres (id, name)
     SELECT * FROM unnest($1::int[], $2::text[])
     ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name`,
    [game.genres.map((genre) => genre.id), game.genres.map((genre) => genre.name)],
  )
  await db.query(
    `INSERT INTO platforms (id, name, slug)
     SELECT * FROM unnest($1::int[], $2::text[], $3::text[])
     ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, slug = EXCLUDED.slug`,
    [
      game.platforms.map((platform) => platform.id),
      game.platforms.map((platform) => platform.name),
      game.platforms.map((platform) => platform.slug),
    ],
  )

  // The links between this game and its genres and platforms.
  await db.query(
    `INSERT INTO game_genres (game_id, genre_id)
     SELECT $1, unnest($2::int[])
     ON CONFLICT DO NOTHING`,
    [gameId, game.genres.map((genre) => genre.id)],
  )
  await db.query(
    `INSERT INTO game_platforms (game_id, platform_id)
     SELECT $1, unnest($2::int[])
     ON CONFLICT DO NOTHING`,
    [gameId, game.platforms.map((platform) => platform.id)],
  )

  return gameId
}
