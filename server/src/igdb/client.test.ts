import { describe, it, expect, vi } from 'vitest'
import { createIgdbSearch } from './client.ts'

const HOUR = 3600

// A fake Twitch + IGDB. Each test says how the games endpoint should answer.
function setup(gamesResponses: (() => Response)[] = []) {
  let time = 0
  let tokensIssued = 0
  const gameRequests: { body: string; token: string | null }[] = []
  const tokenBodies: string[] = []

  const fetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    if (String(input).startsWith('https://id.twitch.tv/')) {
      tokensIssued += 1
      tokenBodies.push(String(init?.body))
      return Response.json({ access_token: `token-${tokensIssued}`, expires_in: HOUR })
    }
    gameRequests.push({
      body: String(init?.body),
      token: new Headers(init?.headers).get('Authorization'),
    })
    return (gamesResponses.shift() ?? (() => Response.json([])))()
  })

  return {
    search: createIgdbSearch({ clientId: 'id', clientSecret: 'secret', fetch, now: () => time }),
    fetch,
    gameRequests,
    tokenBodies,
    tokensIssued: () => tokensIssued,
    passSeconds: (seconds: number) => (time += seconds * 1000),
  }
}

const status = (code: number) => () => new Response('', { status: code })

describe('createIgdbSearch', () => {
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
