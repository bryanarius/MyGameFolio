import { Router } from 'express'
import { AppError } from '../errors.ts'
import { isUniqueViolation, type Database } from '../db/types.ts'
import { hashPassword } from './password.ts'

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

// What the API sends back. Never the password hash.
interface User {
  id: string
  displayName: string
  email: string
}

interface UserRow {
  id: string
  display_name: string
  email: string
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

function toUser(row: UserRow): User {
  return { id: row.id, displayName: row.display_name, email: row.email }
}

export function createAuthRouter(db: Database) {
  const router = Router()

  router.post('/signup', async (req, res) => {
    const { displayName, email, password } = parseSignUp(req.body)
    const passwordHash = await hashPassword(password)

    // No "is this email taken?" check first: two sign-ups at the same moment
    // could both pass it. The database's unique index decides instead.
    try {
      const { rows } = await db.query<UserRow>(
        `INSERT INTO users (display_name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, display_name, email`,
        [displayName, email, passwordHash],
      )
      res.status(201).json({ user: toUser(rows[0]!) })
    } catch (error) {
      if (isUniqueViolation(error, 'users_email_key')) {
        throw new AppError(409, 'An account with that email already exists')
      }
      throw error
    }
  })

  return router
}
