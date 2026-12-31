import { Router } from 'express'
import { AppError } from '../errors.ts'
import {
  GENRE_FILTERS,
  isGenreFilter,
  isPlatformFilter,
  isSortOption,
  PLATFORM_FILTERS,
  SORTS,
  type PlatformFilter,
  type SearchOptions,
} from './filters.ts'
import type { BrowseGames, FindGame, Game, GameDetails, GameInfo, SearchGames, TrendingGames } from './types.ts'

const MIN_LENGTH = 2
const MAX_LENGTH = 100
export const PAGE_SIZE = 20

// Query string values can be missing, repeated (an array), or nested (an
// object), so each one is checked before it's used.

// ?q= is optional: without it, the route browses every game that matches the
// filters.
function parseQuery(value: unknown): string {
  if (value === undefined) return ''
  const query = typeof value === 'string' ? value.trim() : ''
  if (query.length < MIN_LENGTH || query.length > MAX_LENGTH) {
    throw new AppError(400, `Search must be ${MIN_LENGTH} to ${MAX_LENGTH} characters`)
  }
  return query
}

// ?genre=horror: one genre, from GENRE_FILTERS.
function parseGenre(value: unknown) {
  if (value === undefined) return null
  if (typeof value === 'string' && isGenreFilter(value)) return value
  throw new AppError(400, `Genre must be one of: ${Object.keys(GENRE_FILTERS).join(', ')}`)
}

// ?platform=ps5,pc: any number of platforms from PLATFORM_FILTERS, comma-separated.
function parsePlatforms(value: unknown): PlatformFilter[] {
  if (value === undefined) return []
  const names = typeof value === 'string' ? value.split(',') : []
  if (names.length === 0 || !names.every(isPlatformFilter)) {
    throw new AppError(400, `Platforms must be from: ${Object.keys(PLATFORM_FILTERS).join(', ')}`)
  }
  return [...new Set(names)] // ps5,ps5 is just ps5
}

// ?sort=newest. The default is the best match for the search text, or trending
// when browsing; relevance without text means the same as no sort.
function parseSort(value: unknown, query: string): SearchOptions['sort'] {
  const fallback = query ? 'relevance' : 'trending'
  if (value === undefined) return fallback
  if (typeof value !== 'string' || !isSortOption(value)) {
    throw new AppError(400, `Sort must be one of: ${SORTS.join(', ')}`)
  }
  return value === 'relevance' ? fallback : value
}

// ?page= is optional and starts at 1. Like ?q=, it arrives as text (or worse),
// so it has to be checked and turned into a number.
function parsePage(value: unknown): number {
  if (value === undefined) return 1
  const page = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : 0
  if (page < 1) throw new AppError(400, 'Page must be a whole number from 1 up')
  return page
}

// The id is part of the URL, so it arrives as text. Only plain digits count:
// "12abc", "-5", and "1e3" are all rejected, not quietly turned into numbers.
function parseIgdbId(value: string): number {
  const igdbId = /^\d+$/.test(value) ? Number(value) : 0
  if (!Number.isSafeInteger(igdbId) || igdbId < 1) throw new AppError(400, 'Game ids are whole numbers from 1 up')
  return igdbId
}

// findGame returns what the database needs (genre and platform ids, slugs). The
// page only needs names, so send the same shape as everywhere else, plus the
// summary and full release date.
function toGameInfo(details: GameDetails): GameInfo {
  return {
    igdbId: details.igdbId,
    title: details.title,
    coverUrl: details.coverUrl,
    releaseYear: details.releaseDate ? Number(details.releaseDate.slice(0, 4)) : null,
    releaseDate: details.releaseDate,
    summary: details.summary,
    genres: details.genres.map(({ name }) => name),
    platforms: details.platforms.map(({ name }) => name),
    screenshots: details.screenshots,
    videos: details.videos,
  }
}

// What every page of results looks like to the client.
function pageOf(games: Game[], page: number, total: number) {
  // At least 1, so "page 1 of 1" still makes sense when nothing was found.
  return { games, page, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)), totalResults: total }
}

interface GamesRouterDependencies {
  searchGames: SearchGames
  browseGames: BrowseGames
  findGame: FindGame
  trendingGames: TrendingGames
}

// The router is handed its IGDB functions instead of importing IGDB itself,
// so tests can pass in fake ones.
export function createGamesRouter({ searchGames, browseGames, findGame, trendingGames }: GamesRouterDependencies) {
  const router = Router()

  router.get('/trending', async (_req, res) => {
    const games = await trendingGames()
    // The same for every visitor, so browsers (and any cache in between) may
    // reuse it for 10 minutes. The server keeps its own copy for an hour.
    res.set('Cache-Control', 'public, max-age=600')
    res.json({ games })
  })

  router.get('/search', async (req, res) => {
    const query = parseQuery(req.query.q)
    const options: SearchOptions = {
      query,
      genre: parseGenre(req.query.genre),
      platforms: parsePlatforms(req.query.platform),
      sort: parseSort(req.query.sort, query),
    }
    const page = parsePage(req.query.page)
    // Offset pagination: page 1 is results 0–19, page 2 is 20–39, and so on.
    // A page past the end just comes back empty.
    const start = (page - 1) * PAGE_SIZE

    // No text: browse. IGDB pages it, so it can go as deep as IGDB has games.
    if (!query) {
      const { genre, platforms, sort } = options
      const { games, total } = await browseGames({ genre, platforms, sort }, { offset: start, limit: PAGE_SIZE })
      // The same for every visitor, so browsers may reuse a page for 10 minutes.
      res.set('Cache-Control', 'public, max-age=600')
      return res.json(pageOf(games, page, total))
    }

    // Text: search. The ranking needs every match at once (see SEARCH_POOL), so
    // the whole list comes back and this splits it into pages.
    const results = await searchGames(options)
    res.json(pageOf(results.slice(start, start + PAGE_SIZE), page, results.length))
  })

  // Last, so "/search" and "/trending" above are matched as themselves, not as ids.
  router.get('/:igdbId', async (req, res) => {
    const details = await findGame(parseIgdbId(req.params.igdbId))
    if (!details) throw new AppError(404, 'Couldn’t find that game')
    // A game's details rarely change, so browsers may reuse them for an hour.
    res.set('Cache-Control', 'public, max-age=3600')
    res.json({ game: toGameInfo(details) })
  })

  return router
}
