// Types for a player's game collection.
// They mirror the planned database (docs/architecture/data-model.md):
// a Game is shared data from IGDB, and a CollectionEntry is one player's
// relationship with that game (status, rating, notes).

// Must match the server's list (server/src/collection/entries.ts) and the
// database's CHECK constraint. "retired" is for a game with no ending (Minecraft,
// Clash Royale) that you've stopped playing: "completed" isn't true of it, and
// "dropped" sounds like you gave up.
export const PLAY_STATUSES = ['playing', 'completed', 'backlog', 'dropped', 'retired'] as const

export type PlayStatus = (typeof PLAY_STATUSES)[number]

export interface Game {
  igdbId: number
  title: string
  coverUrl: string | null
  releaseYear: number | null
  genres: string[]
  platforms: string[]
}

// A trailer or gameplay video. IGDB's videos are all on YouTube.
export interface GameVideo {
  title: string
  /** The 11-character id in a YouTube link: youtube.com/watch?v=<youtubeId>. */
  youtubeId: string
}

// What the game details page gets: a Game, plus the fields only that page shows.
// Matches the server's GameInfo (server/src/games/types.ts).
export interface GameInfo extends Game {
  /** YYYY-MM-DD, or null if IGDB doesn't know. */
  releaseDate: string | null
  summary: string | null
  /** Screenshot URLs (889×500). */
  screenshots: string[]
  videos: GameVideo[]
}

export interface CollectionEntry {
  id: string
  game: Game
  status: PlayStatus
  /** 1–10, or null when the player hasn't rated the game. */
  rating: number | null
  notes: string | null
  /** The platforms they play it on, some of game.platforms, sorted; empty until chosen. */
  playedOn: string[]
  /** An ISO date or date and time, like 2026-12-20 or 2026-12-20T15:04:05.000Z. */
  addedAt: string
}
