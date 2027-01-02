import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, afterEach, beforeAll, beforeEach, describe, it, expect } from 'vitest'
import { migrate } from './migrate.ts'

// PGlite is real PostgreSQL running inside the test, so these check the actual
// database rules without touching the real database.
// Starting one takes a second or two, so the schema tests share a single copy.

describe('migrate', () => {
  let db: PGlite
  let directory: string

  beforeEach(async () => {
    // create() waits until the database has started. With `new PGlite()` it would
    // finish starting during the first query, inside the test, and that start
    // (several seconds on a slow CI machine) would count against the test's
    // 5-second limit. Hooks have their own, longer limit.
    db = await PGlite.create()
    directory = await mkdtemp(path.join(tmpdir(), 'migrations-'))
    await writeFile(path.join(directory, '002_b.sql'), 'ALTER TABLE a ADD COLUMN b text;')
    await writeFile(path.join(directory, '001_a.sql'), 'CREATE TABLE a (id integer);')
  })

  afterEach(async () => {
    await db.close()
    await rm(directory, { recursive: true })
  })

  it('runs new files in order, and only once', async () => {
    expect(await migrate(db, directory)).toEqual(['001_a.sql', '002_b.sql'])
    expect(await migrate(db, directory)).toEqual([])

    await writeFile(path.join(directory, '003_c.sql'), 'CREATE TABLE c (id integer);')
    expect(await migrate(db, directory)).toEqual(['003_c.sql'])
  })

  it('undoes everything when a file fails, so it can be fixed and run again', async () => {
    await writeFile(path.join(directory, '003_broken.sql'), 'CREATE TABLE c (id integer); SELECT nope;')
    await expect(migrate(db, directory)).rejects.toThrow('nope')

    await writeFile(path.join(directory, '003_broken.sql'), 'CREATE TABLE c (id integer);')
    expect(await migrate(db, directory)).toEqual(['001_a.sql', '002_b.sql', '003_broken.sql'])
  })
})

describe('the schema', () => {
  let db: PGlite
  let userId: string
  let gameId: string

  const insertId = async (sql: string, params: unknown[]) =>
    (await db.query<{ id: string }>(`${sql} RETURNING id`, params)).rows[0]!.id

  const addUser = (email: string) =>
    insertId('INSERT INTO users (display_name, email, password_hash) VALUES ($1, $2, $3)', ['Sam', email, 'hash'])

  const addEntry = (values: { rating?: number; status?: string; platform?: number } = {}) =>
    db.query(
      'INSERT INTO collection_entries (user_id, game_id, rating, status, platform_id) VALUES ($1, $2, $3, $4, $5)',
      [userId, gameId, values.rating ?? null, values.status ?? 'backlog', values.platform ?? null],
    )

  beforeAll(async () => {
    db = new PGlite()
    await migrate(db)
  })

  afterAll(() => db.close())

  // Each test runs inside a transaction that's undone afterward, so none of them
  // can affect another.
  beforeEach(async () => {
    await db.exec('BEGIN')
    userId = await addUser('sam@example.com')
    gameId = await insertId('INSERT INTO games (igdb_id, title) VALUES ($1, $2)', [26226, 'Celeste'])
    await db.exec(`
      INSERT INTO platforms (id, name, slug) VALUES (6, 'PC', 'win'), (167, 'PS5', 'ps5');
      INSERT INTO game_platforms (game_id, platform_id) VALUES ('${gameId}', 6);
    `)
  })

  afterEach(() => db.exec('ROLLBACK'))

  it('treats emails as the same whatever their capitals', async () => {
    await expect(addUser('SAM@example.com')).rejects.toThrow('users_email_key')
  })

  it.each([0, 11])('rejects a rating of %i', async (rating) => {
    await expect(addEntry({ rating })).rejects.toThrow('rating_check')
  })

  it.each([1, 10])('accepts a rating of %i', async (rating) => {
    await expect(addEntry({ rating })).resolves.toBeDefined()
  })

  it('rejects an unknown status', async () => {
    await expect(addEntry({ status: 'wishlist' })).rejects.toThrow('status_check')
  })

  it('rejects the same game twice for one user', async () => {
    await addEntry()
    await expect(addEntry()).rejects.toThrow('user_id_game_id_key')
  })

  it('accepts a platform the game is on', async () => {
    await expect(addEntry({ platform: 6 })).resolves.toBeDefined()
  })

  it('rejects a platform the game is not on', async () => {
    await expect(addEntry({ platform: 167 })).rejects.toThrow('foreign key')
  })

  // collection_entry_platforms (migration 004): the platforms an entry is played on.
  async function newEntry() {
    const { rows } = await db.query('INSERT INTO collection_entries (user_id, game_id) VALUES ($1, $2) RETURNING id', [
      userId,
      gameId,
    ])
    return (rows[0] as { id: string }).id
  }
  const playOn = (entry: string, game: string, platform: number) =>
    db.query('INSERT INTO collection_entry_platforms (entry_id, game_id, platform_id) VALUES ($1, $2, $3)', [
      entry,
      game,
      platform,
    ])

  it('records a platform the entry’s game is on', async () => {
    await expect(playOn(await newEntry(), gameId, 6)).resolves.toBeDefined()
  })

  it('rejects a platform the entry’s game is not on', async () => {
    await expect(playOn(await newEntry(), gameId, 167)).rejects.toThrow('foreign key')
  })

  it('rejects a game that isn’t the entry’s own', async () => {
    const otherGame = await insertId('INSERT INTO games (igdb_id, title) VALUES ($1, $2)', [1, 'Other'])
    await db.query('INSERT INTO game_platforms (game_id, platform_id) VALUES ($1, 167)', [otherGame])
    await expect(playOn(await newEntry(), otherGame, 167)).rejects.toThrow('foreign key')
  })

  it('removes an entry’s platforms with the entry', async () => {
    const entry = await newEntry()
    await playOn(entry, gameId, 6)
    await db.query('DELETE FROM collection_entries WHERE id = $1', [entry])
    expect((await db.query('SELECT 1 FROM collection_entry_platforms')).rows).toHaveLength(0)
  })

  it('starts new entries as an unrated Backlog game', async () => {
    await db.query('INSERT INTO collection_entries (user_id, game_id) VALUES ($1, $2)', [userId, gameId])
    const { rows } = await db.query('SELECT status, rating FROM collection_entries')
    expect(rows).toEqual([{ status: 'backlog', rating: null }])
  })

  it('deletes a collection with its account, but keeps the game', async () => {
    await addEntry()
    await db.query('DELETE FROM users WHERE id = $1', [userId])

    expect((await db.query('SELECT 1 FROM collection_entries')).rows).toHaveLength(0)
    expect((await db.query('SELECT 1 FROM games')).rows).toHaveLength(1)
  })

  it('deletes sessions with their account', async () => {
    await db.query(
      "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '30 days')",
      ['hash', userId],
    )
    await db.query('DELETE FROM users WHERE id = $1', [userId])

    expect((await db.query('SELECT 1 FROM sessions')).rows).toHaveLength(0)
  })
})
