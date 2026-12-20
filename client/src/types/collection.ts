// Types for a player's game collection.
// They mirror the planned database (docs/architecture/data-model.md):
// a Game is shared data from IGDB, and a CollectionEntry is one player's
// relationship with that game (status, rating, notes).

export const PLAY_STATUSES = ['playing', 'completed', 'backlog', 'dropped'] as const

export type PlayStatus = (typeof PLAY_STATUSES)[number]

export interface Game {
  igdbId: number
  title: string
  coverUrl: string | null
  releaseYear: number | null
  genres: string[]
  platforms: string[]
}

export interface CollectionEntry {
  id: string
  game: Game
  status: PlayStatus
  /** 1–10, or null when the player hasn't rated the game. */
  rating: number | null
  notes: string | null
  /** An ISO date or date and time, like 2026-12-20 or 2026-12-20T15:04:05.000Z. */
  addedAt: string
}
