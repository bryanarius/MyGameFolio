import { PGlite } from '@electric-sql/pglite'
import cookieParser from 'cookie-parser'
import express from 'express'
import request from 'supertest'
import { afterAll, afterEach, beforeAll, beforeEach, describe, it, expect } from 'vitest'
import { createApp } from '../app.ts'
import { migrate } from '../db/migrate.ts'
import { errorHandler } from '../errors.ts'
import { unusedDatabase } from '../test/unusedDatabase.ts'
import { requireUser } from './middleware.ts'

describe('requireUser', () => {
  let db: PGlite

  beforeAll(async () => {
    db = new PGlite()
    await migrate(db)
  })

  afterAll(() => db.close())

  beforeEach(() => db.exec('BEGIN'))
  afterEach(() => db.exec('ROLLBACK'))

  // No real route needs an account yet, so the test builds a tiny app with one.
  function privateApp() {
    const app = express()
    app.use(cookieParser())
    app.get('/private', requireUser(db), (req, res) => {
      res.json({ user: req.user })
    })
    app.use(errorHandler)
    return app
  }

  // Signs up through the real app and returns the session cookie it set.
  async function sessionCookie() {
    const response = await request(createApp({ searchGames: async () => [], db }))
      .post('/api/auth/signup')
      .send({ displayName: 'Sam', email: 'sam@example.com', password: 'correct horse' })
    const cookies: string[] = response.get('Set-Cookie') ?? []
    return cookies[0]!.split(';')[0]!
  }

  it('lets a logged-in request through, with the user on req.user', async () => {
    const response = await request(privateApp()).get('/private').set('Cookie', await sessionCookie())

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject({ displayName: 'Sam', email: 'sam@example.com' })
  })

  it('answers 401 without a session', async () => {
    const response = await request(privateApp()).get('/private')

    expect(response.status).toBe(401)
    expect(response.body).toEqual({ error: 'Sign in to do that' })
  })

  it('answers 401 once the session has expired', async () => {
    const cookie = await sessionCookie()
    await db.query("UPDATE sessions SET expires_at = now() - interval '1 second'")

    expect((await request(privateApp()).get('/private').set('Cookie', cookie)).status).toBe(401)
  })
})

describe('rejectCrossSite', () => {
  // Logging out is a changing request that needs no setup, so it stands in for all of them.
  const logOut = (site?: string) => {
    const req = request(createApp({ searchGames: async () => [], db: unusedDatabase })).post('/api/auth/logout')
    return site ? req.set('Sec-Fetch-Site', site) : req
  }

  it.each(['cross-site', 'same-site'])('blocks a changing request marked %s', async (site) => {
    const response = await logOut(site)

    expect(response.status).toBe(403)
    expect(response.body).toEqual({ error: 'Request blocked: it came from another website' })
  })

  it.each(['same-origin', 'none'])('allows a changing request marked %s', async (site) => {
    expect((await logOut(site)).status).toBe(204)
  })

  it('allows a request with no Sec-Fetch-Site header, as curl or a mobile app sends', async () => {
    expect((await logOut()).status).toBe(204)
  })

  it('allows reading requests from other sites', async () => {
    const response = await request(createApp({ searchGames: async () => [], db: unusedDatabase }))
      .get('/api/health')
      .set('Sec-Fetch-Site', 'cross-site')

    expect(response.status).toBe(200)
  })
})
