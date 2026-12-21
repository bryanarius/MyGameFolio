import { Router } from 'express'
import { AppError } from '../errors.ts'
import { isUniqueViolation, type Database } from '../db/types.ts'
import { hashPassword, verifyPassword } from './password.ts'
import { endSession, findSessionUser, SESSION_COOKIE, startSession } from './sessions.ts'
import { toUser, type User, type UserRow } from './user.ts'

// The limits match the users table (display_name varchar(50), email varchar(255)).
const MAX_DISPLAY_NAME = 50
const MAX_EMAIL = 255
const MIN_PASSWORD = 8
// Long enough for any passphrase, short enough that nobody can send a huge one.
const MAX_PASSWORD = 128

// A light check: something@something.something. The only real proof an email
// works is sending to it, which is a later feature.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface SignUp {
  displayName: string
  email: string
  password: string
}

// req.body can be anything a client sends (or undefined), so check every field.
function parseSignUp(body: unknown): SignUp {
  const fields = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {}
  const displayName = typeof fields.displayName === 'string' ? fields.displayName.trim() : ''
  // Stored lowercase, so the address shows up the same way wherever it's used.
  const email = typeof fields.email === 'string' ? fields.email.trim().toLowerCase() : ''
  // Passwords aren't trimmed: spaces can be part of one.
  const password = typeof fields.password === 'string' ? fields.password : ''

  if (displayName.length === 0 || displayName.length > MAX_DISPLAY_NAME) {
    throw new AppError(400, `Display name must be 1 to ${MAX_DISPLAY_NAME} characters`)
  }
  if (email.length > MAX_EMAIL || !EMAIL_PATTERN.test(email)) {
    throw new AppError(400, 'Enter a valid email address')
  }
  if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
    throw new AppError(400, `Password must be ${MIN_PASSWORD} to ${MAX_PASSWORD} characters`)
  }
  return { displayName, email, password }
}

// Log-in only checks that both fields are there. Whether they're right is the
// password check's job.
function parseLogIn(body: unknown): { email: string; password: string } {
  const fields = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {}
  const { email, password } = fields
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    throw new AppError(400, 'Enter your email and password')
  }
  return { email: email.trim(), password }
}

// One message for "no such account" and "wrong password", so log-in doesn't
// tell anyone which emails have accounts.
const wrongLogIn = () => new AppError(401, 'Email or password is incorrect')

export function createAuthRouter(db: Database) {
  const router = Router()

  router.post('/signup', async (req, res) => {
    const { displayName, email, password } = parseSignUp(req.body)
    const passwordHash = await hashPassword(password)

    // No "is this email taken?" check first: two sign-ups at the same moment
    // could both pass it. The database's unique index decides instead.
    let user: User
    try {
      const { rows } = await db.query<UserRow>(
        `INSERT INTO users (display_name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, display_name, email`,
        [displayName, email, passwordHash],
      )
      user = toUser(rows[0]!)
    } catch (error) {
      if (isUniqueViolation(error, 'users_email_key')) {
        throw new AppError(409, 'An account with that email already exists')
      }
      throw error
    }

    // A new account is logged in straight away.
    await startSession(db, res, user.id)
    res.status(201).json({ user })
  })

  router.post('/login', async (req, res) => {
    const { email, password } = parseLogIn(req.body)

    // lower(email) matches the unique index, so this lookup uses it.
    const { rows } = await db.query<UserRow & { password_hash: string }>(
      'SELECT id, display_name, email, password_hash FROM users WHERE lower(email) = lower($1)',
      [email],
    )
    const row = rows[0]
    if (!row || !(await verifyPassword(password, row.password_hash))) throw wrongLogIn()

    await startSession(db, res, row.id)
    res.json({ user: toUser(row) })
  })

  // Who's logged in, or null. The client asks on every page load, since React
  // can't read the HttpOnly cookie itself.
  router.get('/me', async (req, res) => {
    const row = await findSessionUser(db, req.cookies[SESSION_COOKIE])
    // The answer depends on the cookie, so no browser or proxy may reuse it.
    res.set('Cache-Control', 'no-store')
    res.json({ user: row ? toUser(row) : null })
  })

  // Always succeeds, even without a session: either way, you're logged out after.
  router.post('/logout', async (req, res) => {
    await endSession(db, res, req.cookies[SESSION_COOKIE])
    res.status(204).end()
  })

  return router
}
