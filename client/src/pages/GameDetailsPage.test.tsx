import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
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
  screenshots: [],
  videos: [],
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
    const meta = within(screen.getByRole('list', { name: 'Year and genres' }))
    expect(meta.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['2018', 'Platform', 'Indie'])
    // Terms (dt) in the design's order, each with its value (dd) beside it.
    const terms = screen.getAllByRole('term').map((term) => term.textContent)
    expect(terms).toEqual(['Released', 'Platforms', 'Genres'])
    expect(screen.getAllByRole('definition').map((value) => value.textContent)).toEqual([
      'January 25, 2018',
      'Switch, PC',
      'Platform, Indie',
    ])
    expect(screen.getByText(/Help Madeline survive/)).toBeInTheDocument()
    // The date has no time, so it must not slip to the day before in any time zone.
    expect(screen.getByText('January 25, 2018')).toBeInTheDocument()
    // The title is set in an effect, which runs after the page updates: wait for
    // it, or a busy test run can check a moment too early.
    await waitFor(() => expect(document.title).toBe('Celeste | MyGameFolio'))
  })

  it('says so when IGDB knows little about the game', async () => {
    const sparse: GameInfo = { ...celeste, releaseYear: null, releaseDate: null, summary: null, genres: [], platforms: [] }
    fetchMock.mockResolvedValue(Response.json({ game: sparse }))
    renderAt('/games/26226')

    expect(await screen.findByText('IGDB has no description for this game yet.')).toBeInTheDocument()
    expect(screen.getAllByText('Unknown')).toHaveLength(3)
  })

  it('plays the trailer in a dialog, and stops it by removing the player on Close', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ game: { ...celeste, videos: [{ title: 'Launch Trailer', youtubeId: 'FqBj2IGg6Uw' }] } }),
    )
    const user = renderAt('/games/26226')

    const play = await screen.findByRole('button', { name: 'Play trailer' })
    await user.click(play)
    const dialog = within(screen.getByRole('dialog', { name: 'Celeste videos' }))
    // Already playing: no second play button to press.
    expect(dialog.getByTitle('Launch Trailer')).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/FqBj2IGg6Uw?autoplay=1',
    )

    await user.click(dialog.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog', { name: 'Celeste videos' })).not.toBeInTheDocument()
    expect(screen.queryByTitle('Launch Trailer')).not.toBeInTheDocument()
    expect(play).toHaveFocus()
  })

  it('shows a Videos row only with two or more videos, each opening the player at that video', async () => {
    const videos = [
      { title: 'Launch Trailer', youtubeId: 'FqBj2IGg6Uw' },
      { title: 'Gameplay video', youtubeId: '7XKSMt7NW6Q' },
    ]
    fetchMock.mockResolvedValue(Response.json({ game: { ...celeste, videos } }))
    const user = renderAt('/games/26226')

    const row = within(await screen.findByRole('region', { name: 'Videos' }))
    const gameplay = row.getByRole('button', { name: 'Play Gameplay video' })
    await user.click(gameplay)

    const dialog = within(screen.getByRole('dialog', { name: 'Celeste videos' }))
    expect(dialog.getByTitle('Gameplay video')).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/7XKSMt7NW6Q?autoplay=1',
    )
    await user.click(dialog.getByRole('button', { name: 'Close' }))
    expect(gameplay).toHaveFocus()
  })

  it('leaves out the Videos row with only one video', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ game: { ...celeste, videos: [{ title: 'Launch Trailer', youtubeId: 'FqBj2IGg6Uw' }] } }),
    )
    renderAt('/games/26226')

    expect(await screen.findByRole('button', { name: 'Play trailer' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Videos' })).not.toBeInTheDocument()
  })

  it('leaves out Play trailer when the game has no videos', async () => {
    fetchMock.mockResolvedValue(Response.json({ game: celeste }))
    renderAt('/games/26226')

    await screen.findByRole('heading', { level: 1, name: 'Celeste' })
    expect(screen.queryByRole('button', { name: 'Play trailer' })).not.toBeInTheDocument()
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

  describe('the hero', () => {
    // Zelda is in the sample collection: Completed, rated 10.
    const zelda: GameInfo = {
      igdbId: 1029,
      title: 'The Legend of Zelda: Ocarina of Time',
      coverUrl: null,
      releaseYear: 1998,
      releaseDate: '1998-11-21',
      summary: null,
      genres: ['Adventure', 'RPG'],
      platforms: ['Switch'],
      screenshots: [],
      videos: [],
    }

    function hero() {
      return within(screen.getByRole('region', { name: zelda.title }))
    }

    it('adds a game, then offers Edit on the same button, which keeps focus', async () => {
      fetchMock.mockResolvedValue(Response.json({ game: celeste }))
      const user = renderAt('/games/26226')

      expect(await screen.findByText('Not rated')).toBeInTheDocument()
      expect(screen.getByText('Add it to rate it')).toBeInTheDocument()
      const button = screen.getByRole('button', { name: 'Add to collection' })
      await user.click(button)

      expect(await screen.findByRole('button', { name: 'Edit in collection' })).toBe(button)
      expect(button).toHaveFocus()
      expect(screen.getByText('Backlog')).toBeInTheDocument()
      expect(screen.getByText('Not rated')).toBeInTheDocument()
    })

    it('shows the status and rating of a game already in the collection', async () => {
      fetchMock.mockResolvedValue(Response.json({ game: zelda }))
      renderAt('/games/1029')

      await screen.findByRole('heading', { level: 1, name: zelda.title })
      expect(hero().getByText('10/10')).toBeInTheDocument()
      expect(hero().getByText('Completed')).toBeInTheDocument()
      expect(hero().queryByRole('button', { name: 'Add to collection' })).not.toBeInTheDocument()
    })

    it('edits the status and rating in the modal, and the collection page agrees', async () => {
      fetchMock.mockResolvedValue(Response.json({ game: zelda }))
      const user = renderAt('/games/1029')

      await user.click(await screen.findByRole('button', { name: 'Edit in collection' }))
      const dialog = within(screen.getByRole('dialog', { name: 'Edit Game' }))
      await user.click(dialog.getByRole('radio', { name: 'Retired' }))
      await user.click(dialog.getByRole('radio', { name: '7' }))
      await user.click(dialog.getByRole('button', { name: 'Save Changes' }))

      expect(hero().getByText('7/10')).toBeInTheDocument()
      expect(hero().getByText('Retired')).toBeInTheDocument()

      await user.click(within(screen.getByRole('banner')).getByRole('link', { name: 'My collection' }))
      expect(screen.getByRole('combobox', { name: 'Status for The Legend of Zelda: Ocarina of Time' })).toHaveValue(
        'retired',
      )
      expect(screen.getByRole('combobox', { name: 'Rating for The Legend of Zelda: Ocarina of Time' })).toHaveValue('7')
    })
  })
})
