import { PGlite } from '@electric-sql/pglite'
import request from 'supertest'
import { afterAll, afterEach, beforeAll, beforeEach, describe, it, expect } from 'vitest'
import { createApp } from '../app.ts'
import { migrate } from '../db/migrate.ts'
import { verifyPassword } from './password.ts'
import { hashToken } from './sessions.ts'

// A real PostgreSQL in memory, with the real migrations, so the database's own
// rules (like the unique email index) are part of the test.
let db: PGlite
const app = () => createApp({ searchGames: async () => [], db })

beforeAll(async () => {
  db = new PGlite()
  await migrate(db)
})

afterAll(() => db.close())

// Each test's changes are undone afterward, so every test starts with no users.
beforeEach(() => db.exec('BEGIN'))
afterEach(() => db.exec('ROLLBACK'))

const valid = { displayName: 'Sam', email: 'sam@example.com', password: 'correct horse' }

// The session cookie a response set, e.g. "session=abc...; Path=/; HttpOnly; ...".
function sessionCookie(response: request.Response): string | undefined {
  const cookies: string[] = response.get('Set-Cookie') ?? []
  return cookies.find((cookie) => cookie.startsWith('session='))
}

// Just the token from that cookie.
function tokenFrom(cookie: string | undefined): string {
  return cookie!.split(';')[0]!.slice('session='.length)
}

const sessionCount = async () => (await db.query('SELECT 1 FROM sessions')).rows.length

const signUp = () => request(app()).post('/api/auth/signup').send(valid)
const logIn = (body: object) => request(app()).post('/api/auth/login').send(body)

describe('POST /api/auth/signup', () => {
  it('creates an account and returns it without the password', async () => {
    const response = await request(app()).post('/api/auth/signup').send(valid)

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      user: { id: expect.any(String), displayName: 'Sam', email: 'sam@example.com' },
    })
  })

  it('stores a hash that matches the password, never the password itself', async () => {
    await request(app()).post('/api/auth/signup').send(valid)

    const { rows } = await db.query<{ password_hash: string }>('SELECT password_hash FROM users')
    expect(rows[0]!.password_hash).not.toContain(valid.password)
    expect(await verifyPassword(valid.password, rows[0]!.password_hash)).toBe(true)
  })

  it('trims the display name and stores the email in lowercase', async () => {
    const response = await request(app())
      .post('/api/auth/signup')
      .send({ ...valid, displayName: '  Sam  ', email: '  Sam@Example.COM ' })

    expect(response.body.user).toMatchObject({ displayName: 'Sam', email: 'sam@example.com' })
  })

  it('rejects an email that already has an account, whatever its capitals', async () => {
    await request(app()).post('/api/auth/signup').send(valid)
    const response = await request(app())
      .post('/api/auth/signup')
      .send({ ...valid, email: 'SAM@example.com' })

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ error: 'An account with that email already exists' })
  })

  it.each([
    ['a missing display name', { ...valid, displayName: undefined }],
    ['a blank display name', { ...valid, displayName: '   ' }],
    ['a display name over 50 characters', { ...valid, displayName: 'a'.repeat(51) }],
    ['a missing email', { ...valid, email: undefined }],
    ['an email without an @', { ...valid, email: 'sam.example.com' }],
    ['an email that is not a string', { ...valid, email: ['sam@example.com'] }],
    ['a password under 8 characters', { ...valid, password: 'short' }],
    ['a password over 128 characters', { ...valid, password: 'a'.repeat(129) }],
  ])('rejects %s', async (_label, body) => {
    const response = await request(app()).post('/api/auth/signup').send(body)

    expect(response.status).toBe(400)
    expect((await db.query('SELECT 1 FROM users')).rows).toHaveLength(0)
  })

  it('rejects a request with no body', async () => {
    const response = await request(app()).post('/api/auth/signup')

    expect(response.status).toBe(400)
  })

  it('logs the new account in with a cookie scripts cannot read', async () => {
    const cookie = sessionCookie(await signUp())

    expect(cookie).toMatch(/HttpOnly/)
    expect(cookie).toMatch(/Secure/)
    expect(cookie).toMatch(/SameSite=Lax/)
    expect(await sessionCount()).toBe(1)
  })

  it('stores only a hash of the session token', async () => {
    const token = tokenFrom(sessionCookie(await signUp()))

    const { rows } = await db.query<{ token_hash: string }>('SELECT token_hash FROM sessions')
    expect(rows[0]!.token_hash).not.toBe(token)
    expect(rows[0]!.token_hash).toBe(hashToken(token))
  })
})

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await signUp()
  })

  it('logs in with the right password and starts a new session', async () => {
    const response = await logIn({ email: valid.email, password: valid.password })

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject({ displayName: 'Sam', email: 'sam@example.com' })
    expect(sessionCookie(response)).toBeDefined()
    // One session from signing up, one from logging in.
    expect(await sessionCount()).toBe(2)
  })

  it('finds the account whatever capitals the email is typed in', async () => {
    const response = await logIn({ email: ' SAM@Example.com ', password: valid.password })

    expect(response.status).toBe(200)
  })

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrongPassword = await logIn({ email: valid.email, password: 'wrong horse' })
    const unknownEmail = await logIn({ email: 'nobody@example.com', password: valid.password })

    for (const response of [wrongPassword, unknownEmail]) {
      expect(response.status).toBe(401)
      expect(response.body).toEqual({ error: 'Email or password is incorrect' })
      expect(sessionCookie(response)).toBeUndefined()
    }
  })

  it.each([
    ['a missing email', { password: valid.password }],
    ['a missing password', { email: valid.email }],
    ['an empty password', { email: valid.email, password: '' }],
  ])('rejects %s', async (_label, body) => {
    expect((await logIn(body)).status).toBe(400)
  })
})

describe('GET /api/auth/me', () => {
  const me = (cookie?: string) => {
    const req = request(app()).get('/api/auth/me')
    return cookie ? req.set('Cookie', cookie.split(';')[0]!) : req
  }

  it('returns the logged-in account', async () => {
    const response = await me(sessionCookie(await signUp()))

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject({ displayName: 'Sam', email: 'sam@example.com' })
    expect(response.get('Cache-Control')).toBe('no-store')
  })

  it('returns null without a session cookie', async () => {
    expect((await me()).body).toEqual({ user: null })
  })

  it('returns null for an unknown token', async () => {
    expect((await me('session=made-up-token')).body).toEqual({ user: null })
  })

  it('returns null once the session has expired', async () => {
    const cookie = sessionCookie(await signUp())
    await db.query("UPDATE sessions SET expires_at = now() - interval '1 second'")

    expect((await me(cookie)).body).toEqual({ user: null })
  })
})

describe('POST /api/auth/logout', () => {
  it('ends the session and clears the cookie', async () => {
    const cookie = sessionCookie(await signUp())!

    const response = await request(app())
      .post('/api/auth/logout')
      .set('Cookie', cookie.split(';')[0]!)

    expect(response.status).toBe(204)
    expect(await sessionCount()).toBe(0)
    // Clearing a cookie means setting it again, empty and already expired.
    expect(sessionCookie(response)).toMatch(/^session=;.*Expires=Thu, 01 Jan 1970/)
  })

  it('succeeds without a session too', async () => {
    const response = await request(app()).post('/api/auth/logout')

    expect(response.status).toBe(204)
  })
})
