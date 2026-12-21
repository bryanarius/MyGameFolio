import { PGlite } from '@electric-sql/pglite'
import request from 'supertest'
import { afterAll, afterEach, beforeAll, beforeEach, describe, it, expect } from 'vitest'
import { createApp } from '../app.ts'
import { migrate } from '../db/migrate.ts'
import { verifyPassword } from './password.ts'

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
})
