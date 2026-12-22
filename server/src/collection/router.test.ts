import { PGlite } from '@electric-sql/pglite'
import request from 'supertest'
import { afterAll, afterEach, beforeAll, beforeEach, describe, it, expect } from 'vitest'
import { createApp } from '../app.ts'
import { migrate } from '../db/migrate.ts'

let db: PGlite
const app = () => createApp({ searchGames: async () => [], db })

beforeAll(async () => {
  db = new PGlite()
  await migrate(db)
})

afterAll(() => db.close())

beforeEach(() => db.exec('BEGIN'))
afterEach(() => db.exec('ROLLBACK'))

// Signs up through the real route; returns the cookie to send and the new user's id.
async function signUp(email: string) {
  const response = await request(app())
    .post('/api/auth/signup')
    .send({ displayName: 'Player', email, password: 'correct horse' })
  const cookies: string[] = response.get('Set-Cookie') ?? []
  return { cookie: cookies[0]!.split(';')[0]!, userId: response.body.user.id as string }
}

// Adding games isn't built yet, so the tests put them in the database directly.
async function addGame(igdbId: number, title: string) {
  const { rows } = await db.query<{ id: string }>(
    "INSERT INTO games (igdb_id, title, release_date) VALUES ($1, $2, '2018-01-25') RETURNING id",
    [igdbId, title],
  )
  return rows[0]!.id
}

async function addEntry(userId: string, gameId: string, values: { rating?: number; createdAt?: string } = {}) {
  const { rows } = await db.query<{ id: string }>(
    `INSERT INTO collection_entries (user_id, game_id, rating, created_at)
     VALUES ($1, $2, $3, COALESCE($4::timestamptz, now())) RETURNING id`,
    [userId, gameId, values.rating ?? null, values.createdAt ?? null],
  )
  return rows[0]!.id
}

// Two players with one game each, so every test can check they stay apart.
let sam: { cookie: string; userId: string }
let alex: { cookie: string; userId: string }
let celesteEntry: string
let hadesEntry: string

beforeEach(async () => {
  sam = await signUp('sam@example.com')
  alex = await signUp('alex@example.com')

  const celeste = await addGame(26226, 'Celeste')
  await db.exec(`
    INSERT INTO genres (id, name) VALUES (8, 'Platform'), (31, 'Adventure');
    INSERT INTO platforms (id, name, slug) VALUES (6, 'PC', 'win'), (130, 'Switch', 'switch');
    INSERT INTO game_genres (game_id, genre_id) VALUES ('${celeste}', 8), ('${celeste}', 31);
    INSERT INTO game_platforms (game_id, platform_id) VALUES ('${celeste}', 6), ('${celeste}', 130);
  `)
  celesteEntry = await addEntry(sam.userId, celeste, { rating: 9 })
  hadesEntry = await addEntry(alex.userId, await addGame(113112, 'Hades'))
})

const list = (cookie?: string) => {
  const req = request(app()).get('/api/collection')
  return cookie ? req.set('Cookie', cookie) : req
}
const change = (cookie: string, id: string, body: object) =>
  request(app()).patch(`/api/collection/${id}`).set('Cookie', cookie).send(body)
const remove = (cookie: string, id: string) => request(app()).delete(`/api/collection/${id}`).set('Cookie', cookie)

describe('GET /api/collection', () => {
  it('needs an account', async () => {
    expect((await list()).status).toBe(401)
  })

  it('returns only your own entries, with each game’s details', async () => {
    const response = await list(sam.cookie)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      entries: [
        {
          id: celesteEntry,
          game: {
            igdbId: 26226,
            title: 'Celeste',
            coverUrl: null,
            releaseYear: 2018,
            genres: ['Adventure', 'Platform'],
            platforms: ['PC', 'Switch'],
          },
          status: 'backlog',
          rating: 9,
          notes: null,
          addedAt: expect.any(String),
        },
      ],
    })
  })

  it('gives a game with no genres or platforms empty lists', async () => {
    const [hades] = (await list(alex.cookie)).body.entries
    expect(hades.game).toMatchObject({ title: 'Hades', genres: [], platforms: [] })
  })

  it('lists the newest additions first', async () => {
    await addEntry(sam.userId, await addGame(1, 'Older'), { createdAt: '2020-01-01' })
    await addEntry(sam.userId, await addGame(2, 'Newer'), { createdAt: '2099-01-01' })

    const titles = (await list(sam.cookie)).body.entries.map((entry: { game: { title: string } }) => entry.game.title)
    expect(titles).toEqual(['Newer', 'Celeste', 'Older'])
  })
})

describe('PATCH /api/collection/:id', () => {
  it('changes the status and keeps the rating', async () => {
    const response = await change(sam.cookie, celesteEntry, { status: 'completed' })

    expect(response.status).toBe(200)
    expect(response.body.entry).toMatchObject({ id: celesteEntry, status: 'completed', rating: 9 })
  })

  it('changes the rating and keeps the status', async () => {
    const response = await change(sam.cookie, celesteEntry, { rating: 7 })

    expect(response.body.entry).toMatchObject({ status: 'backlog', rating: 7 })
  })

  it('clears the rating with null', async () => {
    const response = await change(sam.cookie, celesteEntry, { rating: null })

    expect(response.body.entry.rating).toBeNull()
  })

  it.each([
    ['an unknown status', { status: 'wishlist' }],
    ['a rating of 0', { rating: 0 }],
    ['a rating of 11', { rating: 11 }],
    ['a rating that is not whole', { rating: 7.5 }],
    ['a rating sent as text', { rating: '7' }],
    ['nothing to change', {}],
  ])('rejects %s', async (_label, body) => {
    expect((await change(sam.cookie, celesteEntry, body)).status).toBe(400)
  })

  it('can’t change someone else’s entry', async () => {
    const response = await change(sam.cookie, hadesEntry, { status: 'dropped' })

    expect(response.status).toBe(404)
    const [hades] = (await list(alex.cookie)).body.entries
    expect(hades.status).toBe('backlog')
  })

  it('answers 404 for an id that isn’t a UUID', async () => {
    expect((await change(sam.cookie, 'not-an-id', { status: 'playing' })).status).toBe(404)
  })
})

describe('DELETE /api/collection/:id', () => {
  it('removes the entry but keeps the shared game', async () => {
    const response = await remove(sam.cookie, celesteEntry)

    expect(response.status).toBe(204)
    expect((await list(sam.cookie)).body.entries).toEqual([])
    expect((await db.query("SELECT 1 FROM games WHERE title = 'Celeste'")).rows).toHaveLength(1)
  })

  it('can’t remove someone else’s entry', async () => {
    expect((await remove(sam.cookie, hadesEntry)).status).toBe(404)
    expect((await list(alex.cookie)).body.entries).toHaveLength(1)
  })

  it('answers 404 the second time', async () => {
    await remove(sam.cookie, celesteEntry)
    expect((await remove(sam.cookie, celesteEntry)).status).toBe(404)
  })
})
