import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { Game, GameInfo } from '../types/collection'
import { LandingHeroArt } from './LandingHeroArt'

const game = (igdbId: number, title: string, genres: string[] = []): Game => ({
  igdbId,
  title,
  coverUrl: null,
  releaseYear: 2021,
  genres,
  platforms: [],
})

const valheim = game(1, 'Valheim', ['RPG', 'Adventure', 'Indie'])
const palworld = game(2, 'Palworld')
const hades = game(3, 'Hades')

// Each game's screenshots; a game missing from here has none.
let screenshotsById: Record<number, string[]>

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  // Fake timers, so a test can move the clock seven seconds in no time.
  vi.useFakeTimers()
  screenshotsById = { 1: ['valheim.jpg'], 2: ['palworld.jpg'], 3: ['hades.jpg'] }
  fetchMock.mockReset()
  // Answers /api/games/:id with that game and its screenshots.
  fetchMock.mockImplementation(async (url) => {
    const id = Number(String(url).split('/').pop())
    const found = [valheim, palworld, hades].find((candidate) => candidate.igdbId === id)!
    const details: GameInfo = {
      ...found,
      releaseDate: null,
      summary: null,
      screenshots: screenshotsById[id] ?? [],
      videos: [],
    }
    return Response.json({ game: details })
  })
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

// Lets the pending requests answer (they resolve as promises, not timers),
// without moving the clock.
const answerRequests = () => act(() => vi.advanceTimersByTimeAsync(0))
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
const requestedIds = () => fetchMock.mock.calls.map(([url]) => Number(String(url).split('/').pop()))
const shownScreenshot = (container: HTMLElement) => container.querySelector('img[data-active]')?.getAttribute('src')

function renderArt(games = [valheim, palworld, hades]) {
  return render(
    <MemoryRouter>
      <LandingHeroArt games={games} />
    </MemoryRouter>,
  )
}

describe('LandingHeroArt', () => {
  it('shows nothing until a screenshot arrives', () => {
    const { container } = renderArt()

    expect(container).toBeEmptyDOMElement()
  })

  it('shows the first game’s screenshot, and loads only one game ahead', async () => {
    const { container } = renderArt()
    await answerRequests()
    await answerRequests()

    expect(shownScreenshot(container)).toBe('valheim.jpg')
    expect(screen.getByRole('link', { name: 'On screen: Valheim' })).toHaveAttribute('href', '/games/1')
    // Palworld is loaded, ready for its turn; Hades isn't asked for yet.
    expect(requestedIds()).toEqual([1, 2])
  })

  it('moves to the next game after seven seconds, then loads the one after', async () => {
    const { container } = renderArt()
    await answerRequests()
    await answerRequests()

    await wait(7000)
    expect(shownScreenshot(container)).toBe('palworld.jpg')
    expect(screen.getByRole('link', { name: 'On screen: Palworld' })).toBeInTheDocument()
    await answerRequests()
    expect(requestedIds()).toEqual([1, 2, 3])
  })

  it('names the game on screen with its first two genres', async () => {
    renderArt()
    await answerRequests()

    const card = screen.getByRole('link', { name: 'On screen: Valheim' })
    expect(card).toHaveTextContent('RPG, Adventure')
    expect(card).not.toHaveTextContent('Indie')
  })

  it('keeps keyboard focus on the card when the game changes', async () => {
    renderArt()
    await answerRequests()
    await answerRequests()

    screen.getByRole('link', { name: 'On screen: Valheim' }).focus()
    await wait(7000)
    expect(screen.getByRole('link', { name: 'On screen: Palworld' })).toHaveFocus()
  })

  it('skips a game with no screenshots', async () => {
    screenshotsById = { 1: ['valheim.jpg'], 3: ['hades.jpg'] }
    const { container } = renderArt()
    await answerRequests()
    await answerRequests()
    await answerRequests()

    expect(requestedIds()).toEqual([1, 2, 3])
    await wait(7000)
    expect(shownScreenshot(container)).toBe('hades.jpg')
  })

  it('stays on the same game once paused', async () => {
    const { container } = renderArt()
    await answerRequests()
    await answerRequests()

    fireEvent.click(screen.getByRole('button', { name: 'Pause the screenshots' }))
    await wait(20000)
    expect(shownScreenshot(container)).toBe('valheim.jpg')

    fireEvent.click(screen.getByRole('button', { name: 'Play the screenshots' }))
    await wait(7000)
    expect(shownScreenshot(container)).toBe('palworld.jpg')
  })

  it('has no pause button with only one screenshot to show', async () => {
    renderArt([valheim])
    await answerRequests()

    expect(screen.getByRole('link', { name: 'On screen: Valheim' })).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
