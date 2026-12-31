import { createApp, type AppDependencies } from '../app.ts'
import type { FindGame } from '../games/types.ts'
import { unusedDatabase } from './unusedDatabase.ts'

// For tests that never look a game up: fails loudly if one ever does.
const unusedFindGame: FindGame = () => Promise.reject(new Error('This test should not look up a game'))

// The app with safe stand-ins for everything a test doesn't pass in, so each
// test names only the parts it actually uses.
export function testApp(dependencies: Partial<AppDependencies> = {}) {
  return createApp({
    searchGames: async () => [],
    browseGames: async () => ({ games: [], total: 0 }),
    findGame: unusedFindGame,
    trendingGames: async () => [],
    db: unusedDatabase,
    ...dependencies,
  })
}
