import { createHash, randomBytes } from 'node:crypto'
import type { CookieOptions, Response } from 'express'
import type { Database } from '../db/types.ts'
import type { UserRow } from './user.ts'

export const SESSION_COOKIE = 'session'
const SESSION_DAYS = 30
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000

const cookieOptions: CookieOptions = {
  // Page scripts can't read it, so an XSS bug can't steal the session.
  httpOnly: true,
  // Only sent over HTTPS. Browsers treat http://localhost as secure, so
  // local development still works.
  secure: true,
  // Not sent when another site submits a form or makes a request to ours,
  // which blocks most CSRF attacks.
  sameSite: 'lax',
  path: '/',
}

// The database only ever sees this hash, never the token itself (see
// migrations/002_create_sessions.sql). The token is random, not chosen by a
// person, so a fast hash is enough.
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

// Starts a session for the user and puts its token in a cookie.
export async function startSession(db: Database, res: Response, userId: string): Promise<void> {
  // 32 random bytes: far too many possibilities to guess.
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_MS)

  await db.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [
    hashToken(token),
    userId,
    expiresAt,
  ])
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, expires: expiresAt })
}

// The account a session token belongs to, or null if the token is missing,
// unknown, or expired.
export async function findSessionUser(db: Database, token: unknown): Promise<UserRow | null> {
  if (typeof token !== 'string') return null
  const { rows } = await db.query<UserRow>(
    `SELECT users.id, users.display_name, users.email
     FROM sessions
     JOIN users ON users.id = sessions.user_id
     WHERE sessions.token_hash = $1 AND sessions.expires_at > now()`,
    [hashToken(token)],
  )
  return rows[0] ?? null
}

// Deletes the session (if there is one) and tells the browser to forget the cookie.
export async function endSession(db: Database, res: Response, token: unknown): Promise<void> {
  if (typeof token === 'string') {
    await db.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)])
  }
  res.clearCookie(SESSION_COOKIE, cookieOptions)
}
