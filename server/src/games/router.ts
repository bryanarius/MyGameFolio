import { Router } from 'express'
import { AppError } from '../errors.ts'
import type { SearchGames } from './types.ts'

const MIN_LENGTH = 2
const MAX_LENGTH = 100

// ?q= can be missing, repeated (an array), or nested (an object), so check it
// before using it.
function parseQuery(value: unknown): string {
  const query = typeof value === 'string' ? value.trim() : ''
  if (query.length < MIN_LENGTH || query.length > MAX_LENGTH) {
    throw new AppError(400, `Search must be ${MIN_LENGTH} to ${MAX_LENGTH} characters`)
  }
  return query
}

// The router is handed its search function instead of importing IGDB itself,
// so tests can pass in a fake one.
export function createGamesRouter(searchGames: SearchGames) {
  const router = Router()

  router.get('/search', async (req, res) => {
    const query = parseQuery(req.query.q)
    res.json({ games: await searchGames(query) })
  })

  return router
}
