import { Router } from 'express'
import { AppError } from '../errors.ts'
import type { SearchGames, TrendingGames } from './types.ts'

const MIN_LENGTH = 2
const MAX_LENGTH = 100
export const PAGE_SIZE = 20

// ?q= can be missing, repeated (an array), or nested (an object), so check it
// before using it.
function parseQuery(value: unknown): string {
  const query = typeof value === 'string' ? value.trim() : ''
  if (query.length < MIN_LENGTH || query.length > MAX_LENGTH) {
    throw new AppError(400, `Search must be ${MIN_LENGTH} to ${MAX_LENGTH} characters`)
  }
  return query
}

// ?page= is optional and starts at 1. Like ?q=, it arrives as text (or worse),
// so it has to be checked and turned into a number.
function parsePage(value: unknown): number {
  if (value === undefined) return 1
  const page = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : 0
  if (page < 1) throw new AppError(400, 'Page must be a whole number from 1 up')
  return page
}

interface GamesRouterDependencies {
  searchGames: SearchGames
  trendingGames: TrendingGames
}

// The router is handed its IGDB functions instead of importing IGDB itself,
// so tests can pass in fake ones.
export function createGamesRouter({ searchGames, trendingGames }: GamesRouterDependencies) {
  const router = Router()

  router.get('/trending', async (_req, res) => {
    const games = await trendingGames()
    // The same for every visitor, so browsers (and any cache in between) may
    // reuse it for 10 minutes. The server keeps its own copy for an hour.
    res.set('Cache-Control', 'public, max-age=600')
    res.json({ games })
  })

  router.get('/search', async (req, res) => {
    const query = parseQuery(req.query.q)
    const page = parsePage(req.query.page)
    const results = await searchGames(query)

    // Offset pagination: page 1 is results 0–19, page 2 is 20–39, and so on.
    // A page past the end just comes back empty.
    const start = (page - 1) * PAGE_SIZE
    res.json({
      games: results.slice(start, start + PAGE_SIZE),
      page,
      // At least 1, so "page 1 of 1" still makes sense when nothing was found.
      totalPages: Math.max(1, Math.ceil(results.length / PAGE_SIZE)),
      totalResults: results.length,
    })
  })

  return router
}
