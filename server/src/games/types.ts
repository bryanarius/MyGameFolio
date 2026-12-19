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

export type SearchGames = (query: string) => Promise<Game[]>
