import pg from 'pg'
import { createApp } from './app.ts'
import type { Database } from './db/types.ts'
import { requireEnv } from './env.ts'
import { createIgdbClient } from './igdb/client.ts'

// Render sets PORT for us. Locally it comes from .env, or falls back to 3000.
const port = Number(process.env.PORT ?? 3000)

// Missing credentials stop the server right away, instead of failing on the first search.
const igdb = createIgdbClient({
  clientId: requireEnv('TWITCH_CLIENT_ID'),
  clientSecret: requireEnv('TWITCH_CLIENT_SECRET'),
})

// A pool keeps a few connections open and lends one to each query, instead of
// connecting again for every request. It doesn't connect until the first query.
const pool = new pg.Pool({ connectionString: requireEnv('DATABASE_URL') })
const db: Database = {
  query: async <Row>(sql: string, params?: unknown[]) => {
    const result = await pool.query(sql, params)
    // pg can't know what shape the rows have, so the caller says (query<UserRow>).
    return { rows: result.rows as Row[] }
  },
}

createApp({
  searchGames: igdb.searchGames,
  browseGames: igdb.browseGames,
  findGame: igdb.findGame,
  trendingGames: igdb.trendingGames,
  db,
}).listen(port, (error) => {
  if (error) throw error
  console.log(`Server listening on http://localhost:${port}`)
})
