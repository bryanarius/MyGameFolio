import { createApp } from './app.ts'
import { requireEnv } from './env.ts'
import { createIgdbSearch } from './igdb/client.ts'

// Render sets PORT for us. Locally it comes from .env, or falls back to 3000.
const port = Number(process.env.PORT ?? 3000)

// Missing credentials stop the server right away, instead of failing on the first search.
const searchGames = createIgdbSearch({
  clientId: requireEnv('TWITCH_CLIENT_ID'),
  clientSecret: requireEnv('TWITCH_CLIENT_SECRET'),
})

createApp({ searchGames }).listen(port, (error) => {
  if (error) throw error
  console.log(`Server listening on http://localhost:${port}`)
})
