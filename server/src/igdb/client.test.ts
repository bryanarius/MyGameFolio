import { describe, it, expect, vi } from 'vitest'
import { createIgdbClient, rankResults, sortResults, type IgdbGame } from './client.ts'
import type { BrowseOptions, SearchOptions } from '../games/filters.ts'

const HOUR = 3600

// A fake Twitch + IGDB. Each test says how the games endpoint should answer.
function setup(gamesResponses: (() => Response)[] = []) {
  let time = 0
  let tokensIssued = 0
  const gameRequests: { url: string; body: string; token: string | null }[] = []
  const tokenBodies: string[] = []

  const fetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    if (String(input).startsWith('https://id.twitch.tv/')) {
      tokensIssued += 1
      tokenBodies.push(String(init?.body))
      return Response.json({ access_token: `token-${tokensIssued}`, expires_in: HOUR })
    }
    gameRequests.push({
      url: String(input),
      body: String(init?.body),
      token: new Headers(init?.headers).get('Authorization'),
    })
    // The count endpoint answers { count }; the games endpoint, a list.
    if (String(input).endsWith('/count')) return Response.json({ count: 1234 })
    return (gamesResponses.shift() ?? (() => Response.json([])))()
  })

  const client = createIgdbClient({ clientId: 'id', clientSecret: 'secret', fetch, now: () => time })

  return {
    // A plain search by default; a test can add filters or a sort.
    search: (query: string, options: Partial<SearchOptions> = {}) =>
      client.searchGames({ query, genre: null, platforms: [], sort: 'relevance', ...options }),
    // Browsing with no filters and the default sort, unless a test says otherwise.
    browse: (options: Partial<BrowseOptions> = {}, page = { offset: 0, limit: 20 }) =>
      client.browseGames({ genre: null, platforms: [], sort: 'trending', ...options }, page),
    findGame: client.findGame,
    trending: client.trendingGames,
    fetch,
    gameRequests,
    tokenBodies,
    tokensIssued: () => tokensIssued,
    passSeconds: (seconds: number) => (time += seconds * 1000),
  }
}

const status = (code: number) => () => new Response('', { status: code })

describe('searchGames', () => {
  it('turns IGDB games into our Game shape', async () => {
    const { search } = setup([
      () =>
        Response.json([
          {
            id: 1,
            name: 'Celeste',
            first_release_date: 1516838400, // 25 Jan 2018
            cover: { image_id: 'co3byy' },
            genres: [{ name: 'Platform' }, { name: 'Role-playing (RPG)' }],
            platforms: [
              { name: 'Nintendo Switch', abbreviation: 'Switch' },
              { name: 'Xbox One', abbreviation: 'XONE' },
              { name: 'Linux' },
            ],
          },
        ]),
    ])

    expect(await search('celeste')).toEqual([
      {
        igdbId: 1,
        title: 'Celeste',
        coverUrl: 'https://images.igdb.com/igdb/image/upload/t_cover_big/co3byy.jpg',
        releaseYear: 2018,
        genres: ['Platform', 'RPG'],
        platforms: ['Switch', 'Xbox One', 'Linux'],
      },
    ])
  })

  it('handles games with missing details', async () => {
    const { search } = setup([() => Response.json([{ id: 2, name: 'Mystery' }])])

    expect(await search('mystery')).toEqual([
      { igdbId: 2, title: 'Mystery', coverUrl: null, releaseYear: null, genres: [], platforms: [] },
    ])
  })

  it('escapes quotes and backslashes so a search cannot change the query', async () => {
    const { search, gameRequests } = setup()

    await search('a"; limit 500; \\')

    expect(gameRequests[0]?.body).toMatch(/^search "a\\"; limit 500; \\\\"; fields /)
  })

  it('adds the genre and platform filters to the search', async () => {
    const { search, gameRequests } = setup()

    await search('dead', { genre: 'horror', platforms: ['ps5', 'pc'] })

    // Horror is one of IGDB's themes, not a genre; "= (167,6)" means on either platform.
    expect(gameRequests[0]?.body).toContain('& themes = (19) & platforms = (167,6);')
  })

  it('reuses its token until shortly before it expires', async () => {
    const { search, tokensIssued, passSeconds } = setup()

    await search('one')
    passSeconds(HOUR - 61)
    await search('two')
    expect(tokensIssued()).toBe(1)

    passSeconds(1)
    await search('three')
    expect(tokensIssued()).toBe(2)
  })

  it('shares one token request between searches made at the same time', async () => {
    const { search, tokensIssued, passSeconds } = setup()

    await Promise.all([search('one'), search('two')])
    expect(tokensIssued()).toBe(1)

    passSeconds(HOUR)
    await Promise.all([search('three'), search('four')])
    expect(tokensIssued()).toBe(2)
  })

  it('gets a new token and retries once when IGDB rejects the old one', async () => {
    const { search, gameRequests } = setup([status(401)])

    expect(await search('celeste')).toEqual([])
    expect(gameRequests.map((request) => request.token)).toEqual(['Bearer token-1', 'Bearer token-2'])
  })

  it('does not retry forever when the new token is rejected too', async () => {
    const { search, gameRequests } = setup([status(401), status(401)])

    await expect(search('celeste')).rejects.toMatchObject({ status: 502 })
    expect(gameRequests).toHaveLength(2)
  })

  it.each([
    [429, 503],
    [500, 502],
  ])('turns an IGDB %i into a %i', async (igdbStatus, ourStatus) => {
    const { search } = setup([status(igdbStatus)])
    await expect(search('celeste')).rejects.toMatchObject({ name: 'AppError', status: ourStatus })
  })

  it('reports a network failure, then recovers on the next search', async () => {
    const { search, fetch } = setup()
    fetch.mockRejectedValueOnce(new TypeError('fetch failed'))

    await expect(search('celeste')).rejects.toMatchObject({ status: 502 })
    expect(await search('celeste')).toEqual([])
  })

  it('sends the secret in the request body, never in a URL', async () => {
    const { search, fetch, tokenBodies } = setup()
    await search('celeste')

    expect(tokenBodies[0]).toContain('client_secret=secret')
    expect(fetch.mock.calls.every(([url]) => !String(url).includes('secret'))).toBe(true)
  })
})

describe('browseGames', () => {
  it('asks IGDB for one page and the total at once, with the same filters', async () => {
    const { browse, gameRequests } = setup([() => Response.json([{ id: 7, name: 'Elden Ring' }])])

    const result = await browse({ genre: 'rpg', sort: 'popular' }, { offset: 40, limit: 20 })

    expect(result).toEqual({
      games: [{ igdbId: 7, title: 'Elden Ring', coverUrl: null, releaseYear: null, genres: [], platforms: [] }],
      total: 1234,
    })
    const [page, count] = gameRequests
    expect(page?.url).toBe('https://api.igdb.com/v4/games')
    expect(page?.body).not.toContain('search "')
    expect(page?.body).toContain('& genres = (12) & cover != null & total_rating_count != null;')
    expect(page?.body).toContain('sort total_rating_count desc; limit 20; offset 40;')
    // The count gets exactly the same where clause, so the total matches the pages.
    expect(count?.url).toBe('https://api.igdb.com/v4/games/count')
    expect(page?.body).toContain(count?.body)
  })

  it('browses trending games: released this past year and already out', async () => {
    const { browse, gameRequests } = setup()

    await browse({ sort: 'trending' })

    expect(gameRequests[0]?.body).toMatch(
      /first_release_date >= -?\d+ & first_release_date <= \d+; sort total_rating_count desc;/,
    )
  })

  it('browses the newest games that are already out, and the best rated with enough ratings', async () => {
    const { browse, gameRequests } = setup()

    await browse({ sort: 'newest' })
    await browse({ sort: 'rated' })

    const pages = gameRequests.filter((request) => !request.url.endsWith('/count'))
    expect(pages[0]?.body).toMatch(/first_release_date <= \d+; sort first_release_date desc;/)
    expect(pages[1]?.body).toMatch(/total_rating_count >= 100; sort total_rating desc;/)
  })
})

describe('findGame', () => {
  it('asks IGDB for that one game and returns what the database stores', async () => {
    const { findGame, gameRequests } = setup([
      () =>
        Response.json([
          {
            id: 26226,
            name: 'Celeste',
            first_release_date: 1516838400, // 25 Jan 2018
            cover: { image_id: 'co3byy' },
            summary: 'Help Madeline survive her inner demons.',
            genres: [{ id: 12, name: 'Role-playing (RPG)' }],
            platforms: [{ id: 49, name: 'Xbox One', abbreviation: 'XONE', slug: 'xboxone' }],
          },
        ]),
    ])

    expect(await findGame(26226)).toEqual({
      igdbId: 26226,
      title: 'Celeste',
      coverUrl: 'https://images.igdb.com/igdb/image/upload/t_cover_big/co3byy.jpg',
      releaseDate: '2018-01-25',
      summary: 'Help Madeline survive her inner demons.',
      genres: [{ id: 12, name: 'RPG' }],
      platforms: [{ id: 49, name: 'Xbox One', slug: 'xboxone' }],
      screenshots: [],
      videos: [],
    })
    expect(gameRequests[0]?.body).toContain('where id = 26226;')
    expect(gameRequests[0]?.body).toContain('screenshots.image_id, videos.name, videos.video_id')
  })

  it('handles a game with missing details', async () => {
    const { findGame } = setup([() => Response.json([{ id: 2, name: 'Mystery' }])])

    expect(await findGame(2)).toEqual({
      igdbId: 2,
      title: 'Mystery',
      coverUrl: null,
      releaseDate: null,
      summary: null,
      genres: [],
      platforms: [],
      screenshots: [],
      videos: [],
    })
  })

  it('returns up to 8 screenshots and 4 videos, skipping video ids that aren’t YouTube ids', async () => {
    const { findGame } = setup([
      () =>
        Response.json([
          {
            id: 26226,
            name: 'Celeste',
            screenshots: Array.from({ length: 10 }, (_, i) => ({ image_id: `sc${i}` })),
            videos: [
              { name: 'Trailer', video_id: 'I2sxnLe_yTk' },
              { name: 'Broken', video_id: '"><script>' },
              { video_id: '7XKSMt7NW6Q' },
              { name: 'Launch Trailer', video_id: 'FqBj2IGg6Uw' },
              { name: 'Too short', video_id: 'abc' },
              { name: 'Gameplay', video_id: '37njFGz8efs' },
              { name: 'One too many', video_id: 'GlePlUL9npA' },
            ],
          },
        ]),
    ])

    const game = await findGame(26226)

    expect(game?.screenshots).toHaveLength(8)
    expect(game?.screenshots[0]).toBe('https://images.igdb.com/igdb/image/upload/t_screenshot_big/sc0.jpg')
    expect(game?.videos).toEqual([
      { title: 'Trailer', youtubeId: 'I2sxnLe_yTk' },
      { title: 'Video', youtubeId: '7XKSMt7NW6Q' },
      { title: 'Launch Trailer', youtubeId: 'FqBj2IGg6Uw' },
      { title: 'Gameplay', youtubeId: '37njFGz8efs' },
    ])
  })

  it('returns null when IGDB has no game with that id', async () => {
    const { findGame } = setup([() => Response.json([])])

    expect(await findGame(999999999)).toBeNull()
  })

  it.each([0, -1, 1.5, Number.NaN])('returns null for %s without asking IGDB', async (id) => {
    const { findGame, gameRequests } = setup()

    expect(await findGame(id)).toBeNull()
    expect(gameRequests).toHaveLength(0)
  })

  it('shares the error handling with search', async () => {
    const { findGame } = setup([status(500)])

    await expect(findGame(26226)).rejects.toMatchObject({ name: 'AppError', status: 502 })
  })
})

describe('trendingGames', () => {
  // 15 Jan 2027, in seconds. The query should cover the year before it.
  const TODAY = 1_799_971_200
  const YEAR = 365 * 24 * HOUR

  it('asks for the most-rated main games released in the past year', async () => {
    const { trending, gameRequests, passSeconds } = setup([() => Response.json([{ id: 3, name: 'Pragmata' }])])
    passSeconds(TODAY)

    expect(await trending()).toEqual([
      { igdbId: 3, title: 'Pragmata', coverUrl: null, releaseYear: null, genres: [], platforms: [] },
    ])
    // The array could be empty as far as TypeScript knows, hence ?.
    const body = gameRequests[0]?.body
    expect(body).toContain(`first_release_date >= ${TODAY - YEAR} & first_release_date <= ${TODAY}`)
    expect(body).toContain('sort total_rating_count desc;')
    expect(body).toContain('limit 8;')
  })

  it('keeps the list for an hour instead of asking IGDB on every visit', async () => {
    const { trending, gameRequests, passSeconds } = setup()

    await trending()
    passSeconds(HOUR - 1)
    await trending()
    expect(gameRequests).toHaveLength(1)

    passSeconds(1)
    await trending()
    expect(gameRequests).toHaveLength(2)
  })

  it('doesn’t keep a failure, so the next visit tries again', async () => {
    const { trending, gameRequests } = setup([status(500), () => Response.json([{ id: 3, name: 'Pragmata' }])])

    await expect(trending()).rejects.toThrow('The game database is unavailable right now.')
    expect(await trending()).toHaveLength(1)
    expect(gameRequests).toHaveLength(2)
  })
})

describe('rankResults', () => {
  const game = (name: string, total_rating_count?: number): IgdbGame => ({ id: name.length, name, total_rating_count })
  const names = (games: IgdbGame[]) => games.map((g) => g.name)

  it('puts the most-rated games first', () => {
    const ranked = rankResults([game('Mario & Sonic', 40), game('Super Mario 64', 900), game('Mario Kart', 500)], 'mario')
    expect(names(ranked)).toEqual(['Super Mario 64', 'Mario Kart', 'Mario & Sonic'])
  })

  it('puts an exact title match first, whatever its ratings', () => {
    const ranked = rankResults([game('Celeste 2', 50), game('Celeste', 3)], '  CELESTE ')
    expect(names(ranked)).toEqual(['Celeste', 'Celeste 2'])
  })

  it('keeps IGDB’s order for games nobody has rated, after the rest', () => {
    const ranked = rankResults([game('Unrated A'), game('Rated', 1), game('Unrated B')], 'x')
    expect(names(ranked)).toEqual(['Rated', 'Unrated A', 'Unrated B'])
  })

  it('doesn’t change the list it was given', () => {
    const games = [game('B', 1), game('A', 2)]
    rankResults(games, 'x')
    expect(names(games)).toEqual(['B', 'A'])
  })
})

describe('sortResults', () => {
  const games: IgdbGame[] = [
    { id: 1, name: 'Old favourite', first_release_date: 100, total_rating: 70, total_rating_count: 900 },
    { id: 2, name: 'New release', first_release_date: 300, total_rating: 85, total_rating_count: 50 },
    { id: 3, name: 'Hidden gem', first_release_date: 200, total_rating: 95, total_rating_count: 5 },
    { id: 4, name: 'Unknown' },
  ]
  // "Now" is a year after 250 (in IGDB's seconds), so only games from 250 on are this past year's.
  const now = (250 + 365 * 24 * 60 * 60) * 1000
  const order = (sort: SearchOptions['sort'], query = 'x') =>
    sortResults(games, { query, genre: null, platforms: [], sort }, now).map((game) => game.id)

  it('sorts by ratings count or release date, with missing values last', () => {
    expect(order('popular')).toEqual([1, 2, 3, 4])
    expect(order('newest')).toEqual([2, 3, 1, 4])
  })

  it('sorts by rating, putting games with too few ratings to trust after the rest', () => {
    // Only the old favourite has 100+ ratings; the others follow, best rated first.
    expect(order('rated')).toEqual([1, 3, 2, 4])
  })

  it('puts this past year’s games first for trending, most rated first, then the rest', () => {
    // Only the new release (300) is within the year; the others follow by ratings count.
    expect(order('trending')).toEqual([2, 1, 3, 4])
  })

  it('keeps IGDB’s order for relevance when browsing, since there’s no text to match', () => {
    expect(order('relevance', '')).toEqual([1, 2, 3, 4])
  })
})
