import { PGlite } from '@electric-sql/pglite'
import request from 'supertest'
import { afterAll, afterEach, beforeAll, beforeEach, describe, it, expect } from 'vitest'
import { migrate } from '../db/migrate.ts'
import type { FindGame, GameDetails } from '../games/types.ts'
import { testApp } from '../test/testApp.ts'
import { MAX_NOTES_LENGTH } from './router.ts'

let db: PGlite

// A fake IGDB that knows one game. lookups records every id it was asked for.
const stardew: GameDetails = {
  igdbId: 17000,
  title: 'Stardew Valley',
  coverUrl: 'https://images.igdb.com/igdb/image/upload/t_cover_big/xrpmydnu9rpxvxfjkiu7.jpg',
  releaseDate: '2016-02-26',
  summary: 'Farming and friendship.',
  genres: [
    { id: 13, name: 'Simulator' },
    { id: 12, name: 'RPG' },
  ],
  platforms: [{ id: 6, name: 'PC', slug: 'win' }],
  screenshots: [],
  videos: [],
}
// On two platforms, one of which (Switch) Sam already plays Celeste on.
const hollowKnight: GameDetails = {
  ...stardew,
  igdbId: 14593,
  title: 'Hollow Knight',
  platforms: [
    { id: 6, name: 'PC', slug: 'win' },
    { id: 130, name: 'Switch', slug: 'switch' },
  ],
}
let lookups: number[]
const findGame: FindGame = async (igdbId) => {
  lookups.push(igdbId)
  return [stardew, hollowKnight].find((game) => game.igdbId === igdbId) ?? null
}

const app = () => testApp({ db, findGame })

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
  lookups = []
  sam = await signUp('sam@example.com')
  alex = await signUp('alex@example.com')

  const celeste = await addGame(26226, 'Celeste')
  await db.exec(`
    INSERT INTO genres (id, name) VALUES (8, 'Platform'), (31, 'Adventure');
    INSERT INTO platforms (id, name, slug) VALUES (6, 'PC', 'win'), (130, 'Switch', 'switch');
    INSERT INTO game_genres (game_id, genre_id) VALUES ('${celeste}', 8), ('${celeste}', 31);
    INSERT INTO game_platforms (game_id, platform_id) VALUES ('${celeste}', 6), ('${celeste}', 130);
  `)
  // A fixed date in the past: inside the test's transaction now() never changes,
  // so anything added during a test would otherwise tie with Celeste.
  celesteEntry = await addEntry(sam.userId, celeste, { rating: 9, createdAt: '2024-01-01' })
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
          playedOn: [],
          platform: null,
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

describe('POST /api/collection', () => {
  const add = (cookie: string, body: object) => request(app()).post('/api/collection').set('Cookie', cookie).send(body)

  it('needs an account', async () => {
    expect((await request(app()).post('/api/collection').send({ igdbId: 17000 })).status).toBe(401)
    expect(lookups).toEqual([])
  })

  // Stardew Valley is only on PC in the fake IGDB, so there's nothing to choose.
  it('looks the game up on IGDB and adds it as an unrated Backlog game', async () => {
    const response = await add(sam.cookie, { igdbId: 17000 })

    expect(response.status).toBe(201)
    expect(response.body.entry).toEqual({
      id: expect.any(String),
      game: {
        igdbId: 17000,
        title: 'Stardew Valley',
        coverUrl: stardew.coverUrl,
        releaseYear: 2016,
        genres: ['RPG', 'Simulator'],
        platforms: ['PC'],
      },
      status: 'backlog',
      rating: null,
      notes: null,
      playedOn: ['PC'],
      platform: 'PC',
      addedAt: expect.any(String),
    })
    expect(lookups).toEqual([17000])
  })

  it('starts a new game on the platform you play the most games on, if it’s on it', async () => {
    await change(sam.cookie, celesteEntry, { playedOn: ['Switch'] })

    const response = await add(sam.cookie, { igdbId: hollowKnight.igdbId })
    expect(response.body.entry.playedOn).toEqual(['Switch'])
  })

  it('leaves a new game’s platform empty when there’s nothing to go on', async () => {
    // Alex plays nothing on PC or Switch yet, and Hollow Knight is on both.
    const response = await add(alex.cookie, { igdbId: hollowKnight.igdbId })
    expect(response.body.entry.playedOn).toEqual([])
  })

  it('appears in the collection afterward, newest first', async () => {
    await add(sam.cookie, { igdbId: 17000 })

    const titles = (await list(sam.cookie)).body.entries.map((entry: { game: { title: string } }) => entry.game.title)
    expect(titles).toEqual(['Stardew Valley', 'Celeste'])
  })

  it('ignores any game details the client sends, and uses IGDB’s', async () => {
    const response = await add(sam.cookie, { igdbId: 17000, title: 'Totally Real Game', coverUrl: 'https://evil.example' })

    expect(response.body.entry.game).toMatchObject({ title: 'Stardew Valley', coverUrl: stardew.coverUrl })
  })

  it('stores the game once, however many people add it', async () => {
    await add(sam.cookie, { igdbId: 17000 })
    await add(alex.cookie, { igdbId: 17000 })

    expect((await db.query('SELECT 1 FROM games WHERE igdb_id = 17000')).rows).toHaveLength(1)
    expect((await db.query('SELECT 1 FROM game_genres')).rows).toHaveLength(4) // Celeste's 2 + Stardew's 2
    expect((await list(alex.cookie)).body.entries).toHaveLength(2)
  })

  it('rejects a game already in your collection', async () => {
    await add(sam.cookie, { igdbId: 17000 })
    const response = await add(sam.cookie, { igdbId: 17000 })

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ error: 'That game is already in your collection' })
  })

  it('answers 404 when IGDB has no such game', async () => {
    const response = await add(sam.cookie, { igdbId: 999 })

    expect(response.status).toBe(404)
    expect((await list(sam.cookie)).body.entries).toHaveLength(1)
  })

  it.each([
    ['no igdbId', {}],
    ['an igdbId sent as text', { igdbId: '17000' }],
    ['an igdbId of 0', { igdbId: 0 }],
    ['an igdbId that is not whole', { igdbId: 1.5 }],
  ])('rejects %s without asking IGDB', async (_label, body) => {
    expect((await add(sam.cookie, body)).status).toBe(400)
    expect(lookups).toEqual([])
  })
})

describe('PATCH /api/collection/:id', () => {
  it('changes the status and keeps the rating', async () => {
    const response = await change(sam.cookie, celesteEntry, { status: 'completed' })

    expect(response.status).toBe(200)
    expect(response.body.entry).toMatchObject({ id: celesteEntry, status: 'completed', rating: 9 })
  })

  // Saving it checks the server's list and the database's CHECK constraint,
  // since these tests run the real migrations.
  it('accepts retired, for a game with no ending', async () => {
    const response = await change(sam.cookie, celesteEntry, { status: 'retired' })

    expect(response.status).toBe(200)
    expect(response.body.entry).toMatchObject({ status: 'retired' })
  })

  it('changes the rating and keeps the status', async () => {
    const response = await change(sam.cookie, celesteEntry, { rating: 7 })

    expect(response.body.entry).toMatchObject({ status: 'backlog', rating: 7 })
  })

  it('clears the rating with null', async () => {
    const response = await change(sam.cookie, celesteEntry, { rating: null })

    expect(response.body.entry.rating).toBeNull()
  })

  it('saves notes, trimmed, and keeps the status and rating', async () => {
    const response = await change(sam.cookie, celesteEntry, { notes: '  The summit is brutal.  ' })

    expect(response.status).toBe(200)
    expect(response.body.entry).toMatchObject({ status: 'backlog', rating: 9, notes: 'The summit is brutal.' })
  })

  it('clears the notes with null, or with only spaces', async () => {
    await change(sam.cookie, celesteEntry, { notes: 'Something' })
    expect((await change(sam.cookie, celesteEntry, { notes: null })).body.entry.notes).toBeNull()

    await change(sam.cookie, celesteEntry, { notes: 'Something' })
    expect((await change(sam.cookie, celesteEntry, { notes: '   ' })).body.entry.notes).toBeNull()
  })

  it('keeps the notes when only the status changes', async () => {
    await change(sam.cookie, celesteEntry, { notes: 'Keep me' })

    const response = await change(sam.cookie, celesteEntry, { status: 'playing' })
    expect(response.body.entry.notes).toBe('Keep me')
  })

  it('saves notes that look like SQL as plain text', async () => {
    const notes = "'); DROP TABLE collection_entries; --"

    const response = await change(sam.cookie, celesteEntry, { notes })
    expect(response.body.entry.notes).toBe(notes)
  })

  it(`accepts notes of exactly ${MAX_NOTES_LENGTH} characters`, async () => {
    const response = await change(sam.cookie, celesteEntry, { notes: 'a'.repeat(MAX_NOTES_LENGTH) })

    expect(response.status).toBe(200)
  })

  it('sets the platforms it’s played on, sorted, and keeps the rest', async () => {
    const response = await change(sam.cookie, celesteEntry, { playedOn: ['Switch', 'PC'] })

    expect(response.status).toBe(200)
    expect(response.body.entry).toMatchObject({ playedOn: ['PC', 'Switch'], status: 'backlog', rating: 9 })
  })

  it('replaces the list: platforms left out are removed', async () => {
    await change(sam.cookie, celesteEntry, { playedOn: ['Switch', 'PC'] })

    expect((await change(sam.cookie, celesteEntry, { playedOn: ['Switch'] })).body.entry.playedOn).toEqual(['Switch'])
  })

  it('keeps the platforms when something else changes, and clears them with an empty list', async () => {
    await change(sam.cookie, celesteEntry, { playedOn: ['Switch'] })

    expect((await change(sam.cookie, celesteEntry, { rating: 7 })).body.entry.playedOn).toEqual(['Switch'])
    expect((await change(sam.cookie, celesteEntry, { playedOn: [] })).body.entry.playedOn).toEqual([])
  })

  it('counts a platform sent twice once', async () => {
    const response = await change(sam.cookie, celesteEntry, { playedOn: ['PC', 'PC'] })
    expect(response.body.entry.playedOn).toEqual(['PC'])
  })

  // Temporary, for the client that's live while this deploys.
  it('still accepts a single platform, and answers with the first as platform', async () => {
    const response = await change(sam.cookie, celesteEntry, { platform: 'Switch' })
    expect(response.body.entry).toMatchObject({ playedOn: ['Switch'], platform: 'Switch' })
    expect((await change(sam.cookie, celesteEntry, { platform: null })).body.entry.playedOn).toEqual([])
  })

  it('rejects a platform the game isn’t on, and changes nothing', async () => {
    await change(sam.cookie, celesteEntry, { playedOn: ['Switch'] })
    const response = await change(sam.cookie, celesteEntry, { playedOn: ['PC', 'PS5'], rating: 2 })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('That game isn’t on PS5')
    const [celeste] = (await list(sam.cookie)).body.entries
    expect(celeste).toMatchObject({ playedOn: ['Switch'], rating: 9 })
  })

  it('answers 404, not 400, for platforms on someone else’s entry', async () => {
    expect((await change(sam.cookie, hadesEntry, { playedOn: ['PC'] })).status).toBe(404)
  })

  it.each([
    ['playedOn that is not a list', { playedOn: 'PC' }],
    ['playedOn with something other than names', { playedOn: [6] }],
    ['a platform that is not text', { platform: 6 }],
    ['notes that are too long', { notes: 'a'.repeat(MAX_NOTES_LENGTH + 1) }],
    ['notes that are not text', { notes: 42 }],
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
