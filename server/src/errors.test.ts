import { afterEach, describe, it, expect, vi } from 'vitest'
import express from 'express'
import request from 'supertest'
import { errorHandler } from './errors.ts'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('errorHandler', () => {
  it('hides the details of an unexpected error, but logs them', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const error = new Error('password=secret')
    const app = express()
    // Express 5 also catches errors from async routes like this one.
    app.get('/', async () => {
      throw error
    })
    app.use(errorHandler)

    const response = await request(app).get('/')

    expect(response.status).toBe(500)
    expect(response.body).toEqual({ error: 'Something went wrong' })
    expect(response.text).not.toContain('secret')
    expect(log).toHaveBeenCalledWith(error)
  })
})
