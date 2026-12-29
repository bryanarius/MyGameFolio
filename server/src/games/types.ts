// What the API sends to the client. It matches the client's Game type
// (client/src/types/collection.ts), so search results and saved games look the same.
export interface Game {
  igdbId: number
  title: string
  coverUrl: string | null
  releaseYear: number | null
  genres: string[]
  platforms: string[]
}

// Every match, best first. The router splits them into pages.
export type SearchGames = (query: string) => Promise<Game[]>

// A short list of popular new games, for the landing page.
export type TrendingGames = () => Promise<Game[]>

// Everything the database stores about a game when someone adds it. Genres and
// platforms keep their IGDB ids, because the genres and platforms tables use them.
export interface GameDetails {
  igdbId: number
  title: string
  coverUrl: string | null
  /** YYYY-MM-DD, or null if IGDB doesn't know. */
  releaseDate: string | null
  summary: string | null
  genres: { id: number; name: string }[]
  platforms: { id: number; name: string; slug: string }[]
}

// What the game details page gets: a Game, plus the fields only that page shows.
export interface GameInfo extends Game {
  /** YYYY-MM-DD, or null if IGDB doesn't know. */
  releaseDate: string | null
  summary: string | null
}

// Looks up one game by its IGDB id; null if IGDB has no such game.
export type FindGame = (igdbId: number) => Promise<GameDetails | null>
