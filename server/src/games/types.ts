import type { BrowseOptions, SearchOptions } from './filters.ts'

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

// Every match for the search text (up to a fixed pool), in the order asked for.
// The router splits them into pages.
export type SearchGames = (options: SearchOptions) => Promise<Game[]>

// One page of every game that matches the filters, with no search text. IGDB
// does the sorting and the paging, so there's no limit on how far it goes.
export type BrowseGames = (
  options: BrowseOptions,
  page: { offset: number; limit: number },
) => Promise<{ games: Game[]; total: number }>

// A short list of popular new games, for the landing page.
export type TrendingGames = () => Promise<Game[]>

// A trailer or gameplay video. IGDB's videos are all on YouTube.
export interface GameVideo {
  title: string
  /** The 11-character id in a YouTube link: youtube.com/watch?v=<youtubeId>. */
  youtubeId: string
}

// Everything IGDB tells us about one game: what the database stores when someone
// adds it, plus the media only the details page shows. Genres and platforms keep
// their IGDB ids, because the genres and platforms tables use them.
export interface GameDetails {
  igdbId: number
  title: string
  coverUrl: string | null
  /** YYYY-MM-DD, or null if IGDB doesn't know. */
  releaseDate: string | null
  summary: string | null
  genres: { id: number; name: string }[]
  platforms: { id: number; name: string; slug: string }[]
  /** Screenshot URLs (889×500), at most a handful. */
  screenshots: string[]
  videos: GameVideo[]
}

// What the game details page gets: a Game, plus the fields only that page shows.
export interface GameInfo extends Game {
  /** YYYY-MM-DD, or null if IGDB doesn't know. */
  releaseDate: string | null
  summary: string | null
  screenshots: string[]
  videos: GameVideo[]
}

// Looks up one game by its IGDB id; null if IGDB has no such game.
export type FindGame = (igdbId: number) => Promise<GameDetails | null>
