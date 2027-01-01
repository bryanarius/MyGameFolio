import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { Game, GameInfo } from '../types/collection'
import { LandingHeroArt } from './LandingHeroArt'

const valheim: Game = {
  igdbId: 104967,
  title: 'Valheim',
  coverUrl: null,
  releaseYear: 2021,
  genres: ['RPG', 'Adventure'],
  platforms: ['PC'],
}

const details = (screenshots: string[]): GameInfo => ({
  ...valheim,
  releaseDate: '2021-02-02',
  summary: null,
  screenshots,
  videos: [],
})

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function renderArt() {
  return render(
    <MemoryRouter>
      <LandingHeroArt game={valheim} />
    </MemoryRouter>,
  )
}

describe('LandingHeroArt', () => {
  it('shows the game’s first screenshot and links to the game it came from', async () => {
    fetchMock.mockResolvedValue(Response.json({ game: details(['https://example.com/shot1.jpg', 'https://example.com/shot2.jpg']) }))
    const { container } = renderArt()

    expect(await screen.findByRole('link', { name: 'Valheim' })).toHaveAttribute('href', '/games/104967')
    expect(screen.getByText(/On screen:/)).toBeInTheDocument()
    // Decoration, so it has empty alt text and no role of its own.
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://example.com/shot1.jpg')
    expect(fetchMock).toHaveBeenCalledWith('/api/games/104967', expect.anything())
  })

  it('shows nothing until the details arrive, or when there are no screenshots', async () => {
    fetchMock.mockResolvedValue(Response.json({ game: details([]) }))
    const { container } = renderArt()

    expect(container).toBeEmptyDOMElement()
    // Wait for the answer, then check it still shows nothing.
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled())
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(container).toBeEmptyDOMElement()
  })
})
