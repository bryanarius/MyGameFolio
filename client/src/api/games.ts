import type { DiscoverFilters } from '../lib/discoverFilters'
import type { Game, GameInfo } from '../types/collection'

const SEARCH_UNREACHABLE = 'Couldn’t reach game search. Check your connection and try again.'
const TRENDING_UNREACHABLE = 'Couldn’t load trending games. Try again in a moment.'
const GAME_UNREACHABLE = 'Couldn’t load this game. Check your connection and try again.'

// The body of an answer: what the route sends when it works, or { error } when it doesn't.
type Answer<T> = Partial<T> & { error?: string }

// GETs one of our routes and reads the JSON. Throws `unreachable` when there's no
// answer, or the answer isn't JSON (such as a hosting error page). Error statuses
// still come back, because fetch only fails when there's no answer at all: each
// caller checks response.ok for itself.
async function getJson<T>(
  path: string,
  unreachable: string,
  signal?: AbortSignal,
): Promise<{ response: Response; body: Answer<T> }> {
  try {
    const response = await fetch(path, { signal })
    const body: Answer<T> = await response.json()
    return { response, body }
  } catch (cause) {
    throw new Error(unreachable, { cause })
  }
}

// One page of search results, best matches first.
export interface SearchPage {
  games: Game[]
  page: number
  totalPages: number
  totalResults: number
}

// Asks our own server, which talks to IGDB. Passing a signal lets the caller cancel.
// With no query, the server browses every game that matches the filters. Only
// the choices that differ from the defaults go in the URL.
export async function searchGames(
  query: string,
  page: number,
  signal: AbortSignal,
  { genre, platforms, sort }: DiscoverFilters = { genre: null, platforms: [], sort: 'relevance' },
): Promise<SearchPage> {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  params.set('page', String(page))
  if (genre) params.set('genre', genre)
  if (platforms.length > 0) params.set('platform', platforms.join(','))
  if (sort !== 'relevance') params.set('sort', sort)
  const { response, body } = await getJson<SearchPage>(`/api/games/search?${params}`, SEARCH_UNREACHABLE, signal)
  if (!response.ok || !body.games) throw new Error(body.error ?? SEARCH_UNREACHABLE)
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
  const { response, body } = await getJson<{ games: Game[] }>('/api/games/trending', TRENDING_UNREACHABLE, signal)
  if (!response.ok || !body.games) throw new Error(body.error ?? TRENDING_UNREACHABLE)
  return body.games
}

// A longer trending list: the first page of Discover's trending browse, the
// same order (most rated, out in the past year) but 20 games instead of 8.
// The sign-in cover wall uses it, so it can show 20 different games.
export async function fetchTrendingPage(signal?: AbortSignal): Promise<Game[]> {
  const { games } = await searchGames('', 1, signal ?? new AbortController().signal, {
    genre: null,
    platforms: [],
    sort: 'trending',
  })
  return games
}

// One game, for its details page; null when IGDB has no game with that id.
// "Not found" isn't a failure the visitor can retry, so it isn't thrown.
export async function fetchGame(igdbId: number, signal?: AbortSignal): Promise<GameInfo | null> {
  const { response, body } = await getJson<{ game: GameInfo }>(`/api/games/${igdbId}`, GAME_UNREACHABLE, signal)
  if (response.status === 404) return null
  if (!response.ok || !body.game) throw new Error(body.error ?? GAME_UNREACHABLE)
  return body.game
}
