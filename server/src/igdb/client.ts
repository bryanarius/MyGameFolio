import { AppError } from '../errors.ts'
import type { Game, SearchGames } from '../games/types.ts'

const TOKEN_URL = 'https://id.twitch.tv/oauth2/token'
const GAMES_URL = 'https://api.igdb.com/v4/games'
const TIMEOUT_MS = 8000
const RESULT_LIMIT = 20
// Get a new token a minute early, so one never expires in the middle of a request.
const EXPIRY_MARGIN_MS = 60_000

interface IgdbClientOptions {
  clientId: string
  clientSecret: string
  // Replaceable in tests, so they never call the real IGDB or wait for real time.
  fetch?: typeof globalThis.fetch
  now?: () => number
}

// The fields we ask for. IGDB leaves out any field it has no value for.
interface IgdbGame {
  id: number
  name: string
  first_release_date?: number
  cover?: { image_id: string }
  genres?: { name: string }[]
  platforms?: { name: string; abbreviation?: string }[]
}

// IGDB's names for a few common genres and platforms are long or cryptic.
const GENRE_NAMES: Record<string, string> = {
  'Role-playing (RPG)': 'RPG',
  "Hack and slash/Beat 'em up": 'Hack and slash',
}
const PLATFORM_NAMES: Record<string, string> = {
  'Series X|S': 'Xbox Series X|S',
  XONE: 'Xbox One',
  X360: 'Xbox 360',
  NGC: 'GameCube',
  WiiU: 'Wii U',
}

function toGame(game: IgdbGame): Game {
  return {
    igdbId: game.id,
    title: game.name,
    coverUrl: game.cover
      ? `https://images.igdb.com/igdb/image/upload/t_cover_big/${game.cover.image_id}.jpg`
      : null,
    // IGDB uses Unix time in seconds; JavaScript dates use milliseconds.
    releaseYear:
      game.first_release_date === undefined
        ? null
        : new Date(game.first_release_date * 1000).getUTCFullYear(),
    genres: (game.genres ?? []).map(({ name }) => GENRE_NAMES[name] ?? name),
    platforms: (game.platforms ?? []).map(({ name, abbreviation }) => {
      const label = abbreviation ?? name
      return PLATFORM_NAMES[label] ?? label
    }),
  }
}

// IGDB queries are text, with the search inside quotes. Without escaping, a quote
// in someone's search could end the string early and change the query, the same
// problem as SQL injection.
function searchQuery(text: string): string {
  const escaped = text.replace(/[\\"]/g, '\\$&').replace(/\s+/g, ' ')
  return [
    `search "${escaped}";`,
    'fields name, first_release_date, cover.image_id, genres.name, platforms.name, platforms.abbreviation;',
    // Leaves out special editions, DLC, bundles and mods. These are IGDB's types for main games,
    // standalone expansions, remakes, remasters, expanded games and ports.
    'where version_parent = null & game_type = (0,4,8,9,10,11);',
    `limit ${RESULT_LIMIT};`,
  ].join(' ')
}

export function createIgdbSearch({
  clientId,
  clientSecret,
  fetch = globalThis.fetch,
  now = Date.now,
}: IgdbClientOptions): SearchGames {
  // Kept in memory between requests, because the server is one long-running process.
  // It stores the promise, so searches that arrive together share one token request.
  let token: Promise<{ value: string; expiresAt: number }> | null = null

  async function send(url: string, init: RequestInit): Promise<Response> {
    try {
      return await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) })
    } catch (cause) {
      throw new AppError(502, 'The game database is not responding. Try again.', { cause })
    }
  }

  async function requestToken() {
    const response = await send(TOKEN_URL, {
      method: 'POST',
      // In the body rather than the URL, because URLs often end up in logs.
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'client_credentials',
      }),
    })
    if (!response.ok) {
      throw new AppError(502, 'Game search is unavailable right now.', {
        cause: new Error(`Twitch token request failed with ${response.status}`),
      })
    }
    const body = (await response.json()) as { access_token: string; expires_in: number }
    return { value: body.access_token, expiresAt: now() + body.expires_in * 1000 - EXPIRY_MARGIN_MS }
  }

  async function getToken(): Promise<string> {
    const stored = token
    if (stored) {
      const current = await stored
      if (current.expiresAt > now()) return current.value
      // Another search may have replaced the expired token while we waited.
      if (token !== stored) return getToken()
    }

    const pending = requestToken()
    token = pending
    try {
      return (await pending).value
    } catch (error) {
      // Forget a failed request, so the next search tries again.
      if (token === pending) token = null
      throw error
    }
  }

  async function requestGames(query: string): Promise<Response> {
    return send(GAMES_URL, {
      method: 'POST',
      headers: { 'Client-ID': clientId, Authorization: `Bearer ${await getToken()}` },
      body: searchQuery(query),
    })
  }

  return async function searchGames(query) {
    let response = await requestGames(query)

    // The token was rejected early, so get a new one and try once more.
    if (response.status === 401) {
      token = null
      response = await requestGames(query)
    }

    if (response.status === 429) {
      throw new AppError(503, 'Too many searches at once. Wait a moment and try again.')
    }
    if (!response.ok) {
      throw new AppError(502, 'Game search is unavailable right now.', {
        cause: new Error(`IGDB search failed with ${response.status}`),
      })
    }
    return ((await response.json()) as IgdbGame[]).map(toGame)
  }
}
