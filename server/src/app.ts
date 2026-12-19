import express from 'express'
import { errorHandler, notFoundHandler } from './errors.ts'
import { createGamesRouter } from './games/router.ts'
import type { SearchGames } from './games/types.ts'

interface AppDependencies {
  searchGames: SearchGames
}

// Builds the app without starting it, so tests can use it without opening a port.
export function createApp({ searchGames }: AppDependencies) {
  const app = express()

  // Don't tell visitors which framework the server runs on.
  app.disable('x-powered-by')

  // Turns JSON request bodies into req.body.
  app.use(express.json())

  // A quick "is the server up?" check, for us and for the hosting provider.
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })

  app.use('/api/games', createGamesRouter(searchGames))

  // Order matters: these come last, so they only run when no route has answered.
  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
