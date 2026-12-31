import { AppError } from '../errors.ts'
import { GENRE_FILTERS, PLATFORM_FILTERS, type BrowseOptions, type SearchOptions, type SortOption } from '../games/filters.ts'
import type { BrowseGames, FindGame, Game, GameDetails, SearchGames, TrendingGames } from '../games/types.ts'

const TOKEN_URL = 'https://id.twitch.tv/oauth2/token'
const GAMES_URL = 'https://api.igdb.com/v4/games'
// The same where clause sent here answers with just how many games match: { count }.
const COUNT_URL = 'https://api.igdb.com/v4/games/count'
const TIMEOUT_MS = 8000
// IGDB ranks search results by how well the text matches, not by which game
// people mean: "mario" puts a dozen Mario & Sonic Olympics games ahead of
// Super Mario Bros. So we ask for every match up to SEARCH_POOL and re-rank
// them all (rankResults below). The games router then splits them into pages.
const SEARCH_POOL = 200
// "Highest rated" only trusts a rating that at least this many people gave. At 20,
// a game 50 people rated 98 beat Elden Ring (2,400 ratings); at 100 the top of
// the list is the well-known classics you'd expect.
export const MIN_RATINGS_FOR_RATED = 100
// "Trending" here means the most-rated games released in the past year: recent
// enough to feel current, and popular enough that most visitors know them.
const TRENDING_COUNT = 8
const TRENDING_WINDOW_DAYS = 365
// Every landing-page visit asks for this list, but it barely changes, so we keep
// it for an hour instead of asking IGDB each time (IGDB allows 4 requests a second).
const TRENDING_CACHE_MS = 60 * 60 * 1000
// The details page shows this many at most: enough to get a feel for the game,
// without sending dozens of images and videos for every page.
const MAX_SCREENSHOTS = 8
const MAX_VIDEOS = 4
// Get a new token a minute early, so one never expires in the middle of a request.
const EXPIRY_MARGIN_MS = 60_000

interface IgdbClientOptions {
  clientId: string
  clientSecret: string
  // Replaceable in tests, so they never call the real IGDB or wait for real time.
  fetch?: typeof globalThis.fetch
  now?: () => number
}

// The fields we ask for. IGDB leaves out any field it has no value for, and
// always includes the id of anything nested (genres, platforms).
export interface IgdbGame {
  id: number
  name: string
  first_release_date?: number
  cover?: { image_id: string }
  summary?: string
  /** How many people have rated the game: our measure of how well known it is. */
  total_rating_count?: number
  /** The average rating, 0–100. */
  total_rating?: number
  genres?: { id: number; name: string }[]
  platforms?: { id: number; name: string; abbreviation?: string; slug?: string }[]
  screenshots?: { image_id: string }[]
  videos?: { name?: string; video_id: string }[]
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

const genreName = (name: string) => GENRE_NAMES[name] ?? name

function platformName({ name, abbreviation }: { name: string; abbreviation?: string }) {
  const label = abbreviation ?? name
  return PLATFORM_NAMES[label] ?? label
}

const coverUrl = (game: IgdbGame) =>
  game.cover ? `https://images.igdb.com/igdb/image/upload/t_cover_big/${game.cover.image_id}.jpg` : null

// IGDB uses Unix time in seconds; JavaScript dates use milliseconds.
const releaseDate = (game: IgdbGame) =>
  game.first_release_date === undefined ? null : new Date(game.first_release_date * 1000)

// For search results.
function toGame(game: IgdbGame): Game {
  return {
    igdbId: game.id,
    title: game.name,
    coverUrl: coverUrl(game),
    releaseYear: releaseDate(game)?.getUTCFullYear() ?? null,
    genres: (game.genres ?? []).map(({ name }) => genreName(name)),
    platforms: (game.platforms ?? []).map(platformName),
  }
}

const screenshotUrl = (imageId: string) =>
  `https://images.igdb.com/igdb/image/upload/t_screenshot_big/${imageId}.jpg`

// A video id ends up inside a URL on the page, so only ids shaped like YouTube's
// (11 letters, digits, "-" or "_") get through. Anything else is dropped.
const YOUTUBE_ID = /^[\w-]{11}$/

function toVideos(game: IgdbGame) {
  return (game.videos ?? [])
    .filter(({ video_id }) => YOUTUBE_ID.test(video_id))
    .slice(0, MAX_VIDEOS)
    .map(({ name, video_id }) => ({ title: name ?? 'Video', youtubeId: video_id }))
}

// For saving a game someone adds: the same names, plus the ids and extra fields
// the database keeps.
function toGameDetails(game: IgdbGame): GameDetails {
  return {
    igdbId: game.id,
    title: game.name,
    coverUrl: coverUrl(game),
    // toISOString() gives "2018-01-25T00:00:00.000Z"; the database only wants the date.
    releaseDate: releaseDate(game)?.toISOString().slice(0, 10) ?? null,
    summary: game.summary ?? null,
    genres: (game.genres ?? []).map(({ id, name }) => ({ id, name: genreName(name) })),
    platforms: (game.platforms ?? []).map((platform) => ({
      id: platform.id,
      name: platformName(platform),
      // Every IGDB platform has a slug; the id is a stand-in just in case.
      slug: platform.slug ?? String(platform.id),
    })),
    screenshots: (game.screenshots ?? []).slice(0, MAX_SCREENSHOTS).map(({ image_id }) => screenshotUrl(image_id)),
    videos: toVideos(game),
  }
}

// Main games only: no special editions, DLC, bundles or mods. These are IGDB's
// types for main games, standalone expansions, remakes, remasters, expanded
// games and ports.
const MAIN_GAMES = 'version_parent = null & game_type = (0,4,8,9,10,11)'
const LIST_FIELDS =
  'fields name, first_release_date, cover.image_id, total_rating, total_rating_count, genres.name, platforms.name, platforms.abbreviation;'

// The ids come from GENRE_FILTERS and PLATFORM_FILTERS, never from the request,
// so they're safe to put in the query text. "platforms = (167,6)" means on any
// of those platforms; IGDB writes "on all of them" with square brackets.
function filterConditions({ genre, platforms }: BrowseOptions): string[] {
  const conditions: string[] = []
  if (genre) {
    const { field, id } = GENRE_FILTERS[genre]
    conditions.push(`${field} = (${id})`)
  }
  if (platforms.length > 0) {
    conditions.push(`platforms = (${platforms.map((platform) => PLATFORM_FILTERS[platform].id).join(',')})`)
  }
  return conditions
}

const BROWSE_SORT: Record<SortOption, string> = {
  relevance: 'total_rating_count desc', // The router never browses by relevance; this is a safe fallback.
  trending: 'total_rating_count desc', // Most rated, among games out this past year (see searchQuery).
  popular: 'total_rating_count desc',
  newest: 'first_release_date desc',
  rated: 'total_rating desc',
}

// With search text, IGDB finds the matches and we sort them (sortResults).
//
// IGDB queries are text, with the search inside quotes. Without escaping, a quote
// in someone's search could end the string early and change the query, the same
// problem as SQL injection.
function searchQuery(options: SearchOptions): string {
  const where = [MAIN_GAMES, ...filterConditions(options)]
  const escaped = options.query.replace(/[\\"]/g, '\\$&').replace(/\s+/g, ' ')
  return [`search "${escaped}";`, LIST_FIELDS, `where ${where.join(' & ')};`, `limit ${SEARCH_POOL};`].join(' ')
}

// Without search text, we're browsing: only games with a cover and some ratings
// count, so the list is games people know rather than thousands of unknowns. The
// page query and the count query share this, so the total matches the pages.
function browseWhere(options: BrowseOptions, nowMs: number): string {
  const where = [MAIN_GAMES, ...filterConditions(options), 'cover != null', 'total_rating_count != null']
  const nowSeconds = Math.floor(nowMs / 1000)
  // Newest and trending mean out already: no games with only a planned date.
  if (options.sort === 'newest') where.push(`first_release_date <= ${nowSeconds}`)
  if (options.sort === 'trending') {
    where.push(`first_release_date >= ${trendingSince(nowMs)}`, `first_release_date <= ${nowSeconds}`)
  }
  if (options.sort === 'rated') where.push(`total_rating_count >= ${MIN_RATINGS_FOR_RATED}`)
  return `where ${where.join(' & ')};`
}

// IGDB sorts and pages: "limit 20; offset 40;" is page 3. offset and limit come
// from the router as whole numbers, never from the request text.
function browseQuery(options: BrowseOptions, nowMs: number, { offset, limit }: { offset: number; limit: number }) {
  return [LIST_FIELDS, browseWhere(options, nowMs), `sort ${BROWSE_SORT[options.sort]};`, `limit ${limit};`, `offset ${offset};`].join(' ')
}

// Biggest first; games with no value go last. sort() keeps the original order
// for ties, so IGDB's order breaks every tie.
function byDescending(value: (game: IgdbGame) => number | undefined) {
  return (games: IgdbGame[]) =>
    [...games].sort((a, b) => (value(b) ?? -Infinity) - (value(a) ?? -Infinity))
}

// The start of the trending window, in IGDB's Unix seconds. Our own clock, so
// safe to put in the query text.
const trendingSince = (nowMs: number) => Math.floor(nowMs / 1000) - TRENDING_WINDOW_DAYS * 24 * 60 * 60

export function sortResults(games: IgdbGame[], { query, sort }: SearchOptions, nowMs: number): IgdbGame[] {
  switch (sort) {
    case 'relevance':
      return query ? rankResults(games, query) : games
    case 'trending': {
      // Search results can be from any year: this past year's games come first,
      // most rated first, then the rest, most rated first.
      const since = trendingSince(nowMs)
      const nowSeconds = Math.floor(nowMs / 1000)
      const isRecent = (game: IgdbGame) =>
        game.first_release_date !== undefined && game.first_release_date >= since && game.first_release_date <= nowSeconds
      const byCount = byDescending((game) => game.total_rating_count)
      return [...byCount(games.filter(isRecent)), ...byCount(games.filter((game) => !isRecent(game)))]
    }
    case 'popular':
      return byDescending((game) => game.total_rating_count)(games)
    case 'newest':
      return byDescending((game) => game.first_release_date)(games)
    case 'rated': {
      // Search results aren't filtered like browsing is, so games with too few
      // ratings to trust go after the rest instead of being left out.
      const trusted = (game: IgdbGame) => (game.total_rating_count ?? 0) >= MIN_RATINGS_FOR_RATED
      const byRating = byDescending((game) => game.total_rating)
      return [...byRating(games.filter(trusted)), ...byRating(games.filter((game) => !trusted(game)))]
    }
  }
}

// Puts the game someone most likely means first:
// 1. a title that exactly matches the search (ignoring capitals and spaces);
// 2. then the most-rated games, since those are the ones most people look for;
// 3. games nobody has rated keep IGDB's text-match order, after the rest.
// sort() keeps the original order for ties, so IGDB's order breaks every tie.
export function rankResults(games: IgdbGame[], query: string): IgdbGame[] {
  const normalize = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').trim()
  const wanted = normalize(query)
  const isExact = (game: IgdbGame) => normalize(game.name) === wanted

  return [...games].sort((a, b) => {
    if (isExact(a) !== isExact(b)) return isExact(a) ? -1 : 1
    return (b.total_rating_count ?? 0) - (a.total_rating_count ?? 0)
  })
}

// Both times come from our own clock, not from a visitor, so they're safe to put
// in the query text.
function trendingQuery(nowMs: number): string {
  const nowSeconds = Math.floor(nowMs / 1000)
  const since = trendingSince(nowMs)
  return [
    'fields name, first_release_date, cover.image_id, genres.name, platforms.name, platforms.abbreviation;',
    `where first_release_date >= ${since} & first_release_date <= ${nowSeconds}`,
    // Only games with a cover and some ratings, since the landing page shows covers
    // and sorts by ratings. Main games only, as in search.
    '& cover != null & total_rating_count != null & version_parent = null & game_type = (0,4,8,9,10,11);',
    'sort total_rating_count desc;',
    `limit ${TRENDING_COUNT};`,
  ].join(' ')
}

// The id is checked to be a whole number before it goes into the query text,
// so it can't change the query the way unescaped search text could.
function lookupQuery(igdbId: number): string {
  return [
    'fields name, first_release_date, cover.image_id, summary, genres.name,',
    'platforms.name, platforms.abbreviation, platforms.slug, screenshots.image_id, videos.name, videos.video_id;',
    `where id = ${igdbId};`,
  ].join(' ')
}

export interface IgdbClient {
  searchGames: SearchGames
  browseGames: BrowseGames
  findGame: FindGame
  trendingGames: TrendingGames
}

export function createIgdbClient({
  clientId,
  clientSecret,
  fetch = globalThis.fetch,
  now = Date.now,
}: IgdbClientOptions): IgdbClient {
  // Kept in memory between requests, because the server is one long-running process.
  // It stores the promise, so searches that arrive together share one token request.
  let token: Promise<{ value: string; expiresAt: number }> | null = null
  // The last trending list and when it goes stale. A failed request isn't kept,
  // so the next visit tries again.
  let trending: { games: Game[]; expiresAt: number } | null = null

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

  async function requestGames(url: string, body: string): Promise<Response> {
    return send(url, {
      method: 'POST',
      headers: { 'Client-ID': clientId, Authorization: `Bearer ${await getToken()}` },
      body,
    })
  }

  // Sends a query to one of IGDB's endpoints. Every request goes through here,
  // so they all share the token and the error handling.
  async function queryIgdb<T>(url: string, body: string): Promise<T> {
    let response = await requestGames(url, body)

    // The token was rejected early, so get a new one and try once more.
    if (response.status === 401) {
      token = null
      response = await requestGames(url, body)
    }

    if (response.status === 429) {
      throw new AppError(503, 'The game database is busy. Wait a moment and try again.')
    }
    if (!response.ok) {
      throw new AppError(502, 'The game database is unavailable right now.', {
        cause: new Error(`IGDB request failed with ${response.status}`),
      })
    }
    return (await response.json()) as T
  }

  const queryGames = (body: string) => queryIgdb<IgdbGame[]>(GAMES_URL, body)

  return {
    async searchGames(options) {
      const games = await queryGames(searchQuery(options))
      return sortResults(games, options, now()).map(toGame)
    },

    async browseGames(options, page) {
      const time = now()
      // The page and the total are separate questions to IGDB; asking both at
      // once makes the wait as long as the slower one, not the two added up.
      const [games, { count }] = await Promise.all([
        queryGames(browseQuery(options, time, page)),
        queryIgdb<{ count: number }>(COUNT_URL, browseWhere(options, time)),
      ])
      return { games: games.map(toGame), total: count }
    },

    async findGame(igdbId) {
      if (!Number.isSafeInteger(igdbId) || igdbId < 1) return null
      const [game] = await queryGames(lookupQuery(igdbId))
      return game ? toGameDetails(game) : null
    },

    async trendingGames() {
      if (trending && trending.expiresAt > now()) return trending.games
      const games = (await queryGames(trendingQuery(now()))).map(toGame)
      trending = { games, expiresAt: now() + TRENDING_CACHE_MS }
      return games
    },
  }
}
