import cookieParser from 'cookie-parser'
import express from 'express'
import { rejectCrossSite } from './auth/middleware.ts'
import { createAuthRouter } from './auth/router.ts'
import { createCollectionRouter } from './collection/router.ts'
import type { Database } from './db/types.ts'
import { errorHandler, notFoundHandler } from './errors.ts'
import { createGamesRouter } from './games/router.ts'
import type { BrowseGames, FindGame, SearchGames, TrendingGames } from './games/types.ts'

export interface AppDependencies {
  searchGames: SearchGames
  browseGames: BrowseGames
  findGame: FindGame
  trendingGames: TrendingGames
  db: Database
}

// Builds the app without starting it, so tests can use it without opening a port.
export function createApp({ searchGames, browseGames, findGame, trendingGames, db }: AppDependencies) {
  const app = express()

  // Don't tell visitors which framework the server runs on.
  app.disable('x-powered-by')

  // Turns JSON request bodies into req.body.
  app.use(express.json())
  // Turns the Cookie header into req.cookies.
  app.use(cookieParser())
  // Before every route, so no changing request from another site gets through.
  // It only reads a header, so it costs nothing to run on every request.
  app.use(rejectCrossSite)

  // A quick "is the server up?" check, for us and for the hosting provider.
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })

  app.use('/api/auth', createAuthRouter(db))
  app.use('/api/collection', createCollectionRouter(db, findGame))
  app.use('/api/games', createGamesRouter({ searchGames, browseGames, findGame, trendingGames }))

  // Order matters: these come last, so they only run when no route has answered.
  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
