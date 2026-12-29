import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '../App'
import type { GameInfo } from '../types/collection'

const celeste: GameInfo = {
  igdbId: 26226,
  title: 'Celeste',
  coverUrl: null,
  releaseYear: 2018,
  releaseDate: '2018-01-25',
  summary: 'Help Madeline survive her inner demons on her journey to the top of Celeste Mountain.',
  genres: ['Platform', 'Indie'],
  platforms: ['Switch', 'PC'],
}

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  return userEvent.setup()
}

describe('GameDetailsPage', () => {
  it('says it’s loading until the game arrives', () => {
    fetchMock.mockReturnValue(new Promise<Response>(() => {}))
    renderAt('/games/26226')

    expect(screen.getByRole('status')).toHaveTextContent('Loading game…')
    expect(fetchMock).toHaveBeenCalledWith('/api/games/26226', expect.anything())
  })

  it('shows the game’s details', async () => {
    fetchMock.mockResolvedValue(Response.json({ game: celeste }))
    renderAt('/games/26226')

    expect(await screen.findByRole('heading', { level: 1, name: 'Celeste' })).toBeInTheDocument()
    expect(screen.getByText('Platform · Indie')).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'Platforms' })).getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText(/Help Madeline survive/)).toBeInTheDocument()
    // The date has no time, so it must not slip to the day before in any time zone.
    expect(screen.getByText('January 25, 2018')).toBeInTheDocument()
    expect(document.title).toBe('Celeste | MyGameFolio')
  })

  it('says so when IGDB knows little about the game', async () => {
    const sparse: GameInfo = { ...celeste, releaseYear: null, releaseDate: null, summary: null, genres: [], platforms: [] }
    fetchMock.mockResolvedValue(Response.json({ game: sparse }))
    renderAt('/games/26226')

    expect(await screen.findByText('IGDB has no description for this game yet.')).toBeInTheDocument()
    expect(screen.getAllByText('Unknown')).toHaveLength(3)
  })

  it('links back to Discover from the breadcrumb', async () => {
    fetchMock.mockResolvedValue(Response.json({ game: celeste }))
    renderAt('/games/26226')

    const trail = within(await screen.findByRole('navigation', { name: 'Breadcrumb' }))
    expect(trail.getByRole('link', { name: 'Discover Games' })).toHaveAttribute('href', '/discover')
    expect(trail.getByText('Celeste')).toHaveAttribute('aria-current', 'page')
  })

  it('shows "Game not found" when IGDB has no such game', async () => {
    fetchMock.mockResolvedValue(Response.json({ error: 'Couldn’t find that game' }, { status: 404 }))
    renderAt('/games/999999999')

    expect(await screen.findByRole('heading', { level: 1, name: 'Game not found' })).toBeInTheDocument()
  })

  it.each(['abc', '0', '12abc'])('shows "Game not found" for /games/%s without asking the server', (id) => {
    renderAt(`/games/${id}`)

    expect(screen.getByRole('heading', { level: 1, name: 'Game not found' })).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows the error, then loads again on Try again', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ error: 'The game database is unavailable right now.' }, { status: 502 }))
      .mockResolvedValueOnce(Response.json({ game: celeste }))
    const user = renderAt('/games/26226')

    expect(await screen.findByRole('alert')).toHaveTextContent('The game database is unavailable right now.')
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Celeste' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
