import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '../App'
import { sampleCollection } from '../data/sampleCollection'
import { card } from '../test/collectionHelpers'
import type { Game } from '../types/collection'

const celeste: Game = {
  igdbId: 26226,
  title: 'Celeste',
  coverUrl: null,
  releaseYear: 2018,
  genres: ['Platform'],
  platforms: ['Switch'],
}

const hades: Game = {
  igdbId: 113112,
  title: 'Hades',
  coverUrl: null,
  releaseYear: 2020,
  genres: ['Roguelike', 'Action'],
  platforms: ['PC'],
}

// fetchMock answers the searches, which is what most tests check. The page also
// browses trending games as soon as it opens, before anything is chosen; that
// request gets its own answer here, so it doesn't use up, or get counted among,
// a test's search answers.
const DEFAULT_BROWSE = '/api/games/search?page=1&sort=trending'
const fetchMock = vi.fn<typeof fetch>()
const browseMock = vi.fn<typeof fetch>()
const found = (...games: Game[]) => Response.json({ games })

beforeEach(() => {
  fetchMock.mockReset()
  browseMock.mockReset().mockImplementation(async () => found(hades))
  vi.stubGlobal('fetch', ((input, init) =>
    String(input) === DEFAULT_BROWSE ? browseMock(input, init) : fetchMock(input, init)) as typeof fetch)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function setup() {
  render(
    <MemoryRouter initialEntries={['/discover']}>
      <App />
    </MemoryRouter>,
  )
  return { user: userEvent.setup(), input: screen.getByLabelText('Search by title') }
}

const resultTitles = async () =>
  within(await screen.findByRole('list', { name: 'Search results' }))
    .getAllByRole('heading')
    .map((heading) => heading.textContent)

describe('DiscoverPage', () => {
  it('opens on trending games, sorted by Trending, and goes back to them when the search is cleared', async () => {
    fetchMock.mockResolvedValue(found(celeste))
    const { user, input } = setup()

    expect(await resultTitles()).toEqual(['Hades'])
    expect(screen.getByLabelText('Sort')).toHaveDisplayValue('Trending')

    await user.type(input, 'celeste')
    expect(await resultTitles()).toEqual(['Celeste'])

    await user.clear(input)
    expect(await resultTitles()).toEqual(['Hades'])
  })

  it('sorts a search by best match, and only offers Best match while something is typed', async () => {
    fetchMock.mockResolvedValue(found(celeste))
    const { user, input } = setup()
    const sort = screen.getByLabelText('Sort')
    expect(within(sort).queryByRole('option', { name: 'Best match' })).not.toBeInTheDocument()

    await user.type(input, 'celeste')

    expect(sort).toHaveDisplayValue('Best match')
    await user.clear(input)
    expect(sort).toHaveDisplayValue('Trending')
  })

  it('keeps a sort the visitor picked, whether or not anything is typed', async () => {
    fetchMock.mockResolvedValue(found(celeste))
    const { user, input } = setup()

    await user.selectOptions(screen.getByLabelText('Sort'), 'Most popular')
    await resultTitles()
    expect(fetchMock.mock.lastCall?.[0]).toBe('/api/games/search?page=1&sort=popular')

    await user.type(input, 'celeste')
    await vi.waitFor(() =>
      expect(fetchMock.mock.lastCall?.[0]).toBe('/api/games/search?q=celeste&page=1&sort=popular'),
    )
  })

  it('shows the full total when browsing, with thousands separators', async () => {
    browseMock.mockResolvedValueOnce(Response.json({ games: [hades], page: 1, totalPages: 1820, totalResults: 36387 }))
    setup()

    expect(await screen.findByText('Showing 1–1 of 36,387 games')).toBeInTheDocument()
  })

  it('says "the top 200" when a search returns as many matches as it can', async () => {
    fetchMock.mockResolvedValue(Response.json({ games: [celeste], page: 1, totalPages: 10, totalResults: 200 }))
    const { user, input } = setup()

    await user.type(input, 'game')

    expect(await screen.findByText('Showing 1–1 of the top 200 games')).toBeInTheDocument()
  })

  it('browses with a genre chosen and nothing typed, then goes back to all games on Reset', async () => {
    fetchMock.mockResolvedValue(found(celeste))
    const { user } = setup()
    const filters = screen.getByRole('complementary', { name: 'Filters' })

    await user.click(within(filters).getByRole('radio', { name: 'Horror' }))

    expect(await resultTitles()).toEqual(['Celeste'])
    expect(fetchMock.mock.calls[0][0]).toBe('/api/games/search?page=1&genre=horror&sort=trending')

    await user.click(within(filters).getByRole('button', { name: 'Reset' }))
    expect(await resultTitles()).toEqual(['Hades'])
    expect(within(filters).getByRole('radio', { name: 'All genres' })).toBeChecked()
    expect(within(filters).queryByRole('button', { name: 'Reset' })).not.toBeInTheDocument()
  })

  it('shows the most-browsed genres first, and the rest on "Show all genres"', async () => {
    fetchMock.mockResolvedValue(found(celeste))
    const { user } = setup()
    const filters = within(screen.getByRole('complementary', { name: 'Filters' }))
    expect(filters.getByRole('radio', { name: 'Fighting' })).toBeInTheDocument()
    expect(filters.queryByRole('radio', { name: 'Puzzle' })).not.toBeInTheDocument()

    await user.click(filters.getByRole('button', { name: 'Show all 23 genres' }))
    await user.click(filters.getByRole('radio', { name: 'Puzzle' }))

    await waitFor(() => expect(fetchMock.mock.lastCall?.[0]).toBe('/api/games/search?page=1&genre=puzzle&sort=trending'))
    // Puzzle is chosen, so the list stays open, with no button to hide it.
    expect(filters.getByRole('radio', { name: 'Puzzle' })).toBeChecked()
    expect(filters.queryByRole('button', { name: /genres/ })).not.toBeInTheDocument()
  })

  it('sends the search with every platform ticked and the sort chosen', async () => {
    fetchMock.mockResolvedValue(found(celeste))
    const { user, input } = setup()
    const filters = screen.getByRole('complementary', { name: 'Filters' })

    await user.click(within(filters).getByRole('checkbox', { name: 'PlayStation 5' }))
    await user.click(within(filters).getByRole('checkbox', { name: 'PC' }))
    await user.selectOptions(screen.getByLabelText('Sort'), 'Newest')
    await user.type(input, 'celeste')
    await resultTitles()

    expect(fetchMock.mock.lastCall?.[0]).toBe('/api/games/search?q=celeste&page=1&platform=ps5%2Cpc&sort=newest')
  })

  it('unticking a platform takes it out of the search', async () => {
    fetchMock.mockResolvedValue(found(celeste))
    const { user } = setup()
    const filters = screen.getByRole('complementary', { name: 'Filters' })

    await user.click(within(filters).getByRole('checkbox', { name: 'PC' }))
    await user.click(within(filters).getByRole('checkbox', { name: 'Nintendo Switch' }))
    await resultTitles()
    await user.click(within(filters).getByRole('checkbox', { name: 'PC' }))

    await vi.waitFor(() =>
      expect(fetchMock.mock.lastCall?.[0]).toBe('/api/games/search?page=1&platform=switch&sort=trending'),
    )
  })

  it('starts again on page 1 when a filter changes', async () => {
    fetchMock.mockResolvedValue(Response.json({ games: [celeste], page: 2, totalPages: 3, totalResults: 41 }))
    const { user, input } = setup()

    await user.type(input, 'celeste')
    await user.click(await screen.findByRole('button', { name: 'Next →' }))
    await vi.waitFor(() => expect(fetchMock.mock.lastCall?.[0]).toContain('page=2'))

    await user.click(within(screen.getByRole('complementary', { name: 'Filters' })).getByRole('radio', { name: 'RPG' }))
    await vi.waitFor(() =>
      expect(fetchMock.mock.lastCall?.[0]).toBe('/api/games/search?q=celeste&page=1&genre=rpg'),
    )
  })

  it('opens the filters in a sheet on phones, which applies each choice and counts the games', async () => {
    fetchMock.mockResolvedValue(found(celeste))
    const { user } = setup()
    const toggle = screen.getByRole('button', { name: 'Filters' })
    expect(toggle).toHaveAttribute('aria-haspopup', 'dialog')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(toggle)
    const sheet = screen.getByRole('dialog', { name: 'Filters' })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await user.click(within(sheet).getByRole('radio', { name: 'RPG' }))
    await user.click(within(sheet).getByRole('checkbox', { name: 'PC' }))
    // Applied at once: the games behind the sheet are already filtered.
    await vi.waitFor(() =>
      expect(fetchMock.mock.lastCall?.[0]).toBe('/api/games/search?page=1&genre=rpg&platform=pc&sort=trending'),
    )
    expect(screen.getByRole('button', { name: 'Filters (2)' })).toBeInTheDocument()

    // The button counts what's showing, and closes the sheet.
    await user.click(await within(sheet).findByRole('button', { name: 'Show 1 game' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Filters (2)' })).toHaveFocus()
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('keeps the sidebar and the sheet in step, since both show the same choices', async () => {
    fetchMock.mockResolvedValue(found(celeste))
    const { user } = setup()

    await user.click(screen.getByRole('button', { name: 'Filters' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('radio', { name: 'Horror' }))

    const sidebar = screen.getByRole('complementary', { name: 'Filters' })
    expect(within(sidebar).getByRole('radio', { name: 'Horror' })).toBeChecked()
    expect(within(screen.getByRole('dialog')).getByRole('radio', { name: 'Horror' })).toBeChecked()
  })

  it('offers to try again when the first games fail to load', async () => {
    browseMock.mockResolvedValueOnce(Response.json({ error: 'IGDB is down' }, { status: 502 }))
    const { user } = setup()

    const alert = await screen.findByRole('alert')
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await resultTitles()).toEqual(['Hades'])
    expect(browseMock).toHaveBeenCalledTimes(2)
  })

  it('searches once after typing stops, then shows the results', async () => {
    fetchMock.mockResolvedValue(found(celeste))
    const { user, input } = setup()

    await user.type(input, 'celeste')
    expect(screen.getByRole('status')).toHaveTextContent('Searching…')

    expect(await resultTitles()).toEqual(['Celeste'])
    expect(screen.getByRole('status')).toHaveTextContent('1 game found')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/games/search?q=celeste&page=1')
  })

  it('does not search for a single character', async () => {
    const { user, input } = setup()

    await user.type(input, 'c')
    await new Promise((resolve) => setTimeout(resolve, 400))

    // Still the trending games it opened with: no new request.
    expect(fetchMock).not.toHaveBeenCalled()
    expect(await resultTitles()).toEqual(['Hades'])
  })

  it('cancels an old search, so a slow answer cannot replace a newer one', async () => {
    let answerOld: (response: Response) => void = () => {}
    fetchMock.mockImplementationOnce(() => new Promise((resolve) => (answerOld = resolve)))
    fetchMock.mockResolvedValueOnce(found({ ...celeste, igdbId: 2, title: 'Hades' }))
    const { user, input } = setup()

    await user.type(input, 'celeste')
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    await user.clear(input)
    await user.type(input, 'hades')
    expect(await resultTitles()).toEqual(['Hades'])
    expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(true)

    answerOld(found(celeste))
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(await resultTitles()).toEqual(['Hades'])
  })

  it('explains the wait when a search is slow', async () => {
    vi.useFakeTimers()
    try {
      fetchMock.mockImplementation(() => new Promise(() => {}))
      const { input } = setup()
      fireEvent.change(input, { target: { value: 'celeste' } })

      await act(() => vi.advanceTimersByTimeAsync(3999))
      expect(screen.getByRole('status')).toHaveTextContent('Searching…')
      await act(() => vi.advanceTimersByTimeAsync(1))
      expect(screen.getByRole('status')).toHaveTextContent('The server may be waking up')
    } finally {
      vi.useRealTimers()
    }
  })

  it('says so when nothing is found', async () => {
    fetchMock.mockResolvedValue(found())
    const { user, input } = setup()

    await user.type(input, 'zzqqxx')

    expect(await screen.findByText('No games found. Try a different title or fewer filters.')).toBeInTheDocument()
  })

  it('shows the server’s error message, and Try again repeats the search', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ error: 'Too many searches at once.' }, { status: 503 }))
    fetchMock.mockResolvedValueOnce(found(celeste))
    const { user, input } = setup()

    await user.type(input, 'celeste')
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many searches at once.')

    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await resultTitles()).toEqual(['Celeste'])
  })

  it.each([
    ['there is no connection', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['the answer is a web page instead of JSON', () => Promise.resolve(new Response('<!doctype html>'))],
  ])('shows a friendly message when %s', async (_case, answer) => {
    fetchMock.mockImplementationOnce(answer)
    const { user, input } = setup()

    await user.type(input, 'celeste')

    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t reach game search.')
  })

  it('adds a game to the collection as Backlog, once', async () => {
    fetchMock.mockResolvedValue(found(celeste))
    const { user, input } = setup()

    await user.type(input, 'celeste')
    await user.click(await screen.findByRole('button', { name: 'Add Celeste to collection' }))

    const button = screen.getByRole('button', { name: 'In collection: Celeste' })
    expect(button).toHaveFocus()
    await user.click(button)

    // The footer has a My collection link too, so use the header's.
    await user.click(within(screen.getByRole('banner')).getByRole('link', { name: 'My collection' }))
    // Logged out, the app shows the sample collection, plus the game just added.
    const total = sampleCollection.length + 1
    expect(screen.getByRole('status')).toHaveTextContent(`Showing ${total} of ${total} games`)
    expect(card('Celeste')).toHaveTextContent('Backlog, not rated')
    // It sorts first, because "Recently added" is the default.
    expect(screen.getAllByRole('heading', { level: 3 })[0]).toHaveTextContent('Celeste')
  })

  it('marks games that are already in the collection', async () => {
    // Logged out, the collection is the sample, so any sample game is "in" it.
    const { game } = sampleCollection[0]
    fetchMock.mockResolvedValue(found(game, celeste))
    const { user, input } = setup()

    await user.type(input, 'resident')

    expect(await screen.findByRole('button', { name: `In collection: ${game.title}` })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add Celeste to collection' })).toBeInTheDocument()
  })

  describe('pages of results', () => {
    // A fake server with 45 matches: pages of 20, 20 and 5.
    const allGames: Game[] = Array.from({ length: 45 }, (_, i) => ({ ...celeste, igdbId: i + 1, title: `Mario ${i + 1}` }))
    function pagedServer() {
      fetchMock.mockImplementation(async (input) => {
        const params = new URL(String(input), 'http://test').searchParams
        const page = Number(params.get('page'))
        return Response.json({
          games: allGames.slice((page - 1) * 20, page * 20),
          page,
          totalPages: 3,
          totalResults: 45,
        })
      })
    }
    const requestedPages = () =>
      fetchMock.mock.calls.map(([input]) => new URL(String(input), 'http://test').searchParams.get('page'))

    it('shows which results are on screen, and moves between pages', async () => {
      pagedServer()
      const { user, input } = setup()

      await user.type(input, 'mario')
      expect((await resultTitles())[0]).toBe('Mario 1')
      expect(screen.getByRole('status')).toHaveTextContent('Showing 1–20 of 45 games')
      expect(screen.getByText('Page 1 of 3')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '← Previous' })).toBeDisabled()

      await user.click(screen.getByRole('button', { name: 'Next →' }))
      expect(await screen.findByText('Page 2 of 3')).toBeInTheDocument()
      expect((await resultTitles())[0]).toBe('Mario 21')
      expect(screen.getByRole('status')).toHaveTextContent('Showing 21–40 of 45 games')

      await user.click(screen.getByRole('button', { name: 'Next →' }))
      expect(await screen.findByText('Showing 41–45 of 45 games')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Next →' })).toBeDisabled()
      expect(requestedPages()).toEqual(['1', '2', '3'])
    })

    it('goes back to page 1 when the search changes', async () => {
      pagedServer()
      const { user, input } = setup()

      await user.type(input, 'mario')
      await user.click(await screen.findByRole('button', { name: 'Next →' }))
      expect(await screen.findByText('Page 2 of 3')).toBeInTheDocument()

      await user.type(input, ' kart')
      expect(await screen.findByText('Page 1 of 3')).toBeInTheDocument()
      expect(requestedPages().at(-1)).toBe('1')
    })

    it('hides the page controls when everything fits on one page', async () => {
      fetchMock.mockResolvedValue(found(celeste))
      const { user, input } = setup()

      await user.type(input, 'celeste')
      await resultTitles()
      expect(screen.queryByRole('navigation', { name: 'Search result pages' })).not.toBeInTheDocument()
    })
  })
})
