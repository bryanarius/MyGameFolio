import { Router, type Request } from 'express'
import { requireUser } from '../auth/middleware.ts'
import type { Database } from '../db/types.ts'
import { AppError } from '../errors.ts'
import { findEntry, listEntries, PLAY_STATUSES, type PlayStatus } from './entries.ts'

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

interface Changes {
  status?: PlayStatus
  // undefined means "leave it"; null means "clear the rating".
  rating?: number | null
}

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
  if (changes.status === undefined && !('rating' in changes)) {
    throw new AppError(400, 'Send a status or a rating to change')
  }
  return changes
}

export function createCollectionRouter(db: Database) {
  const router = Router()

  // Every collection route needs an account. Adding it here, not to the whole
  // app, means only /api/collection requests look up the session.
  router.use(requireUser(db))

  router.get('/', async (req, res) => {
    res.json({ entries: await listEntries(db, userId(req)) })
  })

  router.patch('/:id', async (req, res) => {
    const id = entryId(req)
    const { status, rating } = parseChanges(req.body)

    // COALESCE keeps the current status when none was sent. The rating needs a
    // separate yes/no ($4), because null is a real value for it (unrated).
    // "AND user_id" is the important part: it only matches the user's own entry.
    const { rows } = await db.query(
      `UPDATE collection_entries
       SET status = COALESCE($3, status),
           rating = CASE WHEN $4::boolean THEN $5::smallint ELSE rating END,
           updated_at = now()
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, userId(req), status ?? null, rating !== undefined, rating ?? null],
    )
    if (rows.length === 0) throw notFound()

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
