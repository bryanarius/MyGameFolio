import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { createApp } from './app.ts'
import { unusedDatabase } from './test/unusedDatabase.ts'

const app = createApp({ searchGames: async () => [], db: unusedDatabase })

describe('app', () => {
  it('answers the health check', async () => {
    const response = await request(app).get('/api/health')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ status: 'ok' })
  })

  it('answers unknown routes with a JSON 404', async () => {
    const response = await request(app).get('/api/nope')

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: 'Not found' })
  })

  it('answers invalid JSON with a 400, not a server error', async () => {
    const response = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{ "broken": ')

    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: 'Invalid request' })
  })
})
