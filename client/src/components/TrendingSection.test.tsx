import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import type { Game } from '../types/collection'
import { useTrending } from '../hooks/useTrending'
import { TrendingSection } from './TrendingSection'

const celeste: Game = {
  igdbId: 26226,
  title: 'Celeste',
  coverUrl: null,
  releaseYear: 2018,
  genres: ['Platform', 'Indie', 'Adventure'],
  platforms: ['Switch'],
}

const hades: Game = {
  igdbId: 113112,
  title: 'Hades',
  coverUrl: null,
  releaseYear: 2020,
  genres: [],
  platforms: ['PC'],
}

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

// The landing page loads the games and passes them in; this does the same.
function LoadedSection() {
  const { state, retry } = useTrending()
  return <TrendingSection state={state} retry={retry} />
}

function renderSection() {
  render(
    <MemoryRouter>
      <LoadedSection />
    </MemoryRouter>,
  )
  return userEvent.setup()
}

describe('TrendingSection', () => {
  it('says it’s loading until the games arrive', () => {
    // A server that never answers, like one still waking up.
    fetchMock.mockReturnValue(new Promise<Response>(() => {}))
    renderSection()

    expect(screen.getByRole('status')).toHaveTextContent('Loading trending games…')
    expect(screen.getByRole('heading', { level: 2, name: 'Trending now' })).toBeInTheDocument()
  })

  it('shows each game with its first two genres, or its year when it has none', async () => {
    fetchMock.mockResolvedValue(Response.json({ games: [celeste, hades] }))
    renderSection()

    const items = await screen.findAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByRole('heading', { name: 'Celeste' })).toBeInTheDocument()
    expect(within(items[0]).getByText('Platform, Indie')).toBeInTheDocument()
    expect(within(items[1]).getByText('2020')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('ranks the games in an ordered list, with a #1, #2… badge on each cover', async () => {
    fetchMock.mockResolvedValue(Response.json({ games: [celeste, hades] }))
    renderSection()

    const items = await screen.findAllByRole('listitem')
    expect(items[0].closest('ol')).not.toBeNull()
    expect(items[0]).toHaveTextContent('#1')
    expect(items[1]).toHaveTextContent('#2')
  })

  it('links each game to its page', async () => {
    fetchMock.mockResolvedValue(Response.json({ games: [celeste] }))
    renderSection()

    expect(await screen.findByRole('link', { name: 'Celeste' })).toHaveAttribute('href', '/games/26226')
  })

  it('shows one row of six, leaving the rest to Discover', async () => {
    const eight = Array.from({ length: 8 }, (_, index) => ({ ...celeste, igdbId: index + 1, title: `Game ${index + 1}` }))
    fetchMock.mockResolvedValue(Response.json({ games: eight }))
    renderSection()

    expect(await screen.findAllByRole('listitem')).toHaveLength(6)
    expect(screen.queryByRole('heading', { name: 'Game 7' })).not.toBeInTheDocument()
  })

  it('links to Discover for more games', () => {
    fetchMock.mockReturnValue(new Promise<Response>(() => {}))
    renderSection()

    expect(screen.getByRole('link', { name: 'Browse all games' })).toHaveAttribute('href', '/discover')
  })

  it('shows the error, then loads again on Try again', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ error: 'The game database is unavailable right now.' }, { status: 502 }))
      .mockResolvedValueOnce(Response.json({ games: [celeste] }))
    const user = renderSection()

    expect(await screen.findByRole('alert')).toHaveTextContent('The game database is unavailable right now.')
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('heading', { name: 'Celeste' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('says so when there are no trending games', async () => {
    fetchMock.mockResolvedValue(Response.json({ games: [] }))
    renderSection()

    expect(await screen.findByText(/No trending games right now/)).toBeInTheDocument()
  })
})
