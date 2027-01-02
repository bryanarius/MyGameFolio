import { Router, type Request } from 'express'
import { requireUser } from '../auth/middleware.ts'
import { isUniqueViolation, type Database } from '../db/types.ts'
import { AppError } from '../errors.ts'
import type { FindGame } from '../games/types.ts'
import { findEntry, listEntries, PLAY_STATUSES, type PlayStatus } from './entries.ts'
import { saveGame } from './saveGame.ts'

// Entry ids are UUIDs. Anything else can't be an entry, and passing it to
// PostgreSQL would be an error (a 500) instead of a plain "not found".
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// The same answer whether the entry doesn't exist or belongs to someone else,
// so nobody can find out which ids exist.
const notFound = () => new AppError(404, 'That game isn’t in your collection')

function entryId(req: Request): string {
  const id = req.params.id
  if (typeof id !== 'string' || !UUID_PATTERN.test(id)) throw notFound()
  return id
}

// requireUser runs first for every route here, so req.user is always set.
const userId = (req: Request) => req.user!.id

// Long enough for a real note, short enough that nobody can store a novel.
export const MAX_NOTES_LENGTH = 2000

interface Changes {
  status?: PlayStatus
  // undefined means "leave it"; null means "clear the rating".
  rating?: number | null
  // The same: undefined leaves the notes, null clears them.
  notes?: string | null
  // Every platform it's played on, by name as in the game's list; [] clears them.
  playedOn?: string[]
}

// Generous: a game is rarely on more than a dozen platforms.
const MAX_PLATFORMS = 30

function parseChanges(body: unknown): Changes {
  const fields = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {}
  const changes: Changes = {}

  if ('status' in fields) {
    if (!PLAY_STATUSES.includes(fields.status as PlayStatus)) {
      throw new AppError(400, `Status must be one of: ${PLAY_STATUSES.join(', ')}`)
    }
    changes.status = fields.status as PlayStatus
  }
  if ('rating' in fields) {
    const { rating } = fields
    if (rating !== null && !(Number.isInteger(rating) && (rating as number) >= 1 && (rating as number) <= 10)) {
      throw new AppError(400, 'Rating must be a whole number from 1 to 10, or null')
    }
    changes.rating = rating as number | null
  }
  if ('notes' in fields) {
    const { notes } = fields
    if (notes !== null && typeof notes !== 'string') throw new AppError(400, 'Notes must be text, or null')
    // Spaces at either end are dropped, and a note that's only spaces counts as no note.
    const trimmed = notes?.trim() ?? ''
    if (trimmed.length > MAX_NOTES_LENGTH) {
      throw new AppError(400, `Notes can be up to ${MAX_NOTES_LENGTH} characters`)
    }
    changes.notes = trimmed === '' ? null : trimmed
  }
  if ('playedOn' in fields) {
    const { playedOn } = fields
    if (!Array.isArray(playedOn) || playedOn.length > MAX_PLATFORMS || !playedOn.every((name) => typeof name === 'string')) {
      throw new AppError(400, 'playedOn must be a list of platform names')
    }
    // A name sent twice counts once.
    changes.playedOn = [...new Set(playedOn as string[])]
  } else if ('platform' in fields) {
    // Temporary: the client that's live while this deploys sends one platform.
    // Remove with CollectionEntry.platform.
    const { platform } = fields
    if (platform !== null && typeof platform !== 'string') throw new AppError(400, 'Platform must be text, or null')
    changes.playedOn = platform === null ? [] : [platform]
  }
  if (Object.keys(changes).length === 0) {
    throw new AppError(400, 'Send a status, rating, notes, or platforms to change')
  }
  return changes
}

// The client sends only the IGDB id, never the game's details: the server gets
// those from IGDB itself, so nobody can save a made-up title or cover.
function parseIgdbId(body: unknown): number {
  const igdbId = typeof body === 'object' && body !== null ? (body as Record<string, unknown>).igdbId : undefined
  if (typeof igdbId !== 'number' || !Number.isSafeInteger(igdbId) || igdbId < 1) {
    throw new AppError(400, 'Send the igdbId of the game to add')
  }
  return igdbId
}

// The ids of the platforms, found by name among the ones the entry's game is
// on. A name missing from the answer means the game isn't on it, or the entry
// isn't the user's (the PATCH then answers 404, as for any entry that isn't yours).
async function platformIdsFor(db: Database, userId: string, entryId: string, names: string[]) {
  const { rows } = await db.query<{ id: number; name: string }>(
    `SELECT DISTINCT ON (platform.name) platform.id, platform.name FROM collection_entries entry
     JOIN game_platforms ON game_platforms.game_id = entry.game_id
     JOIN platforms platform ON platform.id = game_platforms.platform_id
     WHERE entry.id = $1 AND entry.user_id = $2 AND platform.name = ANY($3::text[])`,
    [entryId, userId, names],
  )
  return new Map(rows.map((row) => [row.name, row.id]))
}

// The platform a new entry starts on: of the platforms this game is on, the one
// the user plays the most games on (ties alphabetical, as in Gaming DNA). If
// they've played none of them yet, the game's only platform, when it has just
// one. Otherwise null: there's nothing sensible to guess.
async function defaultPlatformId(db: Database, userId: string, gameId: string): Promise<number | null> {
  const { rows } = await db.query<{ id: number }>(
    `SELECT game_platforms.platform_id AS id
     FROM game_platforms
     JOIN platforms platform ON platform.id = game_platforms.platform_id
     LEFT JOIN (
       SELECT played.platform_id, count(*) AS games
       FROM collection_entry_platforms played
       JOIN collection_entries entry ON entry.id = played.entry_id
       WHERE entry.user_id = $1
       GROUP BY played.platform_id
     ) mine ON mine.platform_id = game_platforms.platform_id
     WHERE game_platforms.game_id = $2
       AND (mine.games IS NOT NULL OR (SELECT count(*) FROM game_platforms WHERE game_id = $2) = 1)
     ORDER BY mine.games DESC NULLS LAST, lower(platform.name)
     LIMIT 1`,
    [userId, gameId],
  )
  return rows[0]?.id ?? null
}

// The router is handed its IGDB lookup instead of importing it, so tests can pass a fake.
export function createCollectionRouter(db: Database, findGame: FindGame) {
  const router = Router()

  // Every collection route needs an account. Adding it here, not to the whole
  // app, means only /api/collection requests look up the session.
  router.use(requireUser(db))

  router.get('/', async (req, res) => {
    res.json({ entries: await listEntries(db, userId(req)) })
  })

  router.post('/', async (req, res) => {
    const details = await findGame(parseIgdbId(req.body))
    if (!details) throw new AppError(404, 'Couldn’t find that game')

    const gameId = await saveGame(db, details)

    // Chosen before the entry exists, so the new game doesn't count itself.
    const platformId = await defaultPlatformId(db, userId(req), gameId)

    // New entries start as an unrated Backlog game (the table's defaults).
    // The unique rule on (user_id, game_id) stops the same game being added
    // twice, even if two requests arrive at once.
    let entryId: string
    try {
      const { rows } = await db.query<{ id: string }>(
        'INSERT INTO collection_entries (user_id, game_id) VALUES ($1, $2) RETURNING id',
        [userId(req), gameId],
      )
      entryId = rows[0]!.id
    } catch (error) {
      if (isUniqueViolation(error, 'collection_entries_user_id_game_id_key')) {
        throw new AppError(409, 'That game is already in your collection')
      }
      throw error
    }

    if (platformId !== null) {
      await db.query('INSERT INTO collection_entry_platforms (entry_id, game_id, platform_id) VALUES ($1, $2, $3)', [
        entryId,
        gameId,
        platformId,
      ])
    }

    res.status(201).json({ entry: await findEntry(db, userId(req), entryId) })
  })

  router.patch('/:id', async (req, res) => {
    const id = entryId(req)
    const { status, rating, notes, playedOn } = parseChanges(req.body)

    // Platforms arrive as names, and each has to be one the game is on (the
    // table's foreign key insists too). Which 4xx depends on why one isn't found.
    let platformIds: number[] = []
    if (playedOn && playedOn.length > 0) {
      const found = await platformIdsFor(db, userId(req), id, playedOn)
      const missing = playedOn.find((name) => !found.has(name))
      if (missing !== undefined) {
        if (!(await findEntry(db, userId(req), id))) throw notFound()
        throw new AppError(400, `That game isn’t on ${missing}`)
      }
      platformIds = playedOn.map((name) => found.get(name)!)
    }

    // COALESCE keeps the current status when none was sent. The rating and notes
    // each need a separate yes/no ($4, $6), because null is a real value for them
    // (unrated, no notes). The text is a query parameter, never part of the SQL,
    // so a note can't change the query.
    // "AND user_id" is the important part: it only matches the user's own entry.
    const { rows } = await db.query(
      `UPDATE collection_entries
       SET status = COALESCE($3, status),
           rating = CASE WHEN $4::boolean THEN $5::smallint ELSE rating END,
           notes = CASE WHEN $6::boolean THEN $7::text ELSE notes END,
           updated_at = now()
       WHERE id = $1 AND user_id = $2
       RETURNING id, game_id`,
      [id, userId(req), status ?? null, rating !== undefined, rating ?? null, notes !== undefined, notes ?? null],
    )
    if (rows.length === 0) throw notFound()

    // The platforms, when sent: the list replaces the old one. Rows no longer
    // listed go, new ones come in, and ones already there stay (ON CONFLICT).
    // One statement, so it all happens or none of it does: a failure can't
    // leave the old platforms removed and the new ones missing. The delete and
    // insert never touch the same row, since deleted rows aren't in the list.
    // After the UPDATE above, so it's only ever the user's own entry.
    if (playedOn !== undefined) {
      const { game_id: gameId } = rows[0] as { game_id: string }
      await db.query(
        `WITH removed AS (
           DELETE FROM collection_entry_platforms
           WHERE entry_id = $1 AND NOT (platform_id = ANY($3::int[]))
         )
         INSERT INTO collection_entry_platforms (entry_id, game_id, platform_id)
         SELECT $1, $2, unnest($3::int[])
         ON CONFLICT DO NOTHING`,
        [id, gameId, platformIds],
      )
    }

    res.json({ entry: await findEntry(db, userId(req), id) })
  })

  router.delete('/:id', async (req, res) => {
    const { rows } = await db.query('DELETE FROM collection_entries WHERE id = $1 AND user_id = $2 RETURNING id', [
      entryId(req),
      userId(req),
    ])
    if (rows.length === 0) throw notFound()

    // The game stays in the games table: it's shared, and others may have it.
    res.status(204).end()
  })

  return router
}
