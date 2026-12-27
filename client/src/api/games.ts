import type { Game } from '../types/collection'

const UNREACHABLE = 'Couldn’t reach game search. Check your connection and try again.'
const TRENDING_UNREACHABLE = 'Couldn’t load trending games. Try again in a moment.'

// One page of search results, best matches first.
export interface SearchPage {
  games: Game[]
  page: number
  totalPages: number
  totalResults: number
}

// Asks our own server, which talks to IGDB. Passing a signal lets the caller cancel.
export async function searchGames(query: string, page: number, signal: AbortSignal): Promise<SearchPage> {
  let response: Response
  let body: Partial<SearchPage> & { error?: string }
  try {
    const params = new URLSearchParams({ q: query, page: String(page) })
    response = await fetch(`/api/games/search?${params}`, { signal })
    body = await response.json()
  } catch (cause) {
    // No connection, or an answer that isn't JSON (such as a hosting error page).
    throw new Error(UNREACHABLE, { cause })
  }
  // fetch only fails when there's no answer at all, so error statuses need their own check.
  if (!response.ok || !body.games) throw new Error(body.error ?? UNREACHABLE)
  return {
    games: body.games,
    page: body.page ?? page,
    totalPages: body.totalPages ?? 1,
    totalResults: body.totalResults ?? body.games.length,
  }
}

// The most-rated games released in the last year, for the landing page. The
// server picks them and caches them, so every visitor gets the same list.
export async function fetchTrending(signal?: AbortSignal): Promise<Game[]> {
  let response: Response
  let body: { games?: Game[]; error?: string }
  try {
    response = await fetch('/api/games/trending', { signal })
    body = await response.json()
  } catch (cause) {
    throw new Error(TRENDING_UNREACHABLE, { cause })
  }
  if (!response.ok || !body.games) throw new Error(body.error ?? TRENDING_UNREACHABLE)
  return body.games
}
