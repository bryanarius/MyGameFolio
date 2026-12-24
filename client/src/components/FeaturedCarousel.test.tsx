import { afterEach, describe, it, expect, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FeaturedCarousel } from './FeaturedCarousel'
import { makeGame } from '../test/fixtures'

const cover = (name: string) => `https://example.com/${name}.jpg`
const games = [
  makeGame({ igdbId: 1, title: 'Sky Raiders', releaseYear: 2026, genres: ['Shooter', 'Action', 'Indie'], coverUrl: cover('sky') }),
  makeGame({ igdbId: 2, title: 'Cozy Farm', releaseYear: null, coverUrl: cover('cozy') }),
  makeGame({ igdbId: 3, title: 'Dragon Saga', coverUrl: cover('dragon') }),
]

// The caption names the featured game; the covers around it are hidden from
// screen readers, so this reads what a screen reader would.
const featuredTitle = () => screen.getByRole('heading', { level: 2 }).textContent

function setup() {
  const user = userEvent.setup()
  render(<FeaturedCarousel games={games} />)
  return user
}

describe('FeaturedCarousel', () => {
  it('starts on the first game, with its year and first two genres', () => {
    setup()

    expect(featuredTitle()).toBe('Sky Raiders')
    expect(screen.getByText('2026 · Shooter · Action')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show Sky Raiders' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('moves forward and back, wrapping around at both ends', async () => {
    const user = setup()

    await user.click(screen.getByRole('button', { name: 'Previous game' }))
    expect(featuredTitle()).toBe('Dragon Saga')

    await user.click(screen.getByRole('button', { name: 'Next game' }))
    await user.click(screen.getByRole('button', { name: 'Next game' }))
    expect(featuredTitle()).toBe('Cozy Farm')
    expect(screen.getByText('TBA · Adventure')).toBeInTheDocument()
  })

  it('jumps to a game from its dot, and marks only that dot', async () => {
    const user = setup()

    await user.click(screen.getByRole('button', { name: 'Show Dragon Saga' }))

    expect(featuredTitle()).toBe('Dragon Saga')
    expect(screen.getAllByRole('button', { pressed: true })).toEqual([
      screen.getByRole('button', { name: 'Show Dragon Saga' }),
    ])
  })

  it('features a side cover when it’s clicked', async () => {
    const user = setup()

    // The covers are hidden from screen readers, so find them by their alt text.
    await user.click(screen.getByAltText('Cozy Farm cover art'))
    expect(featuredTitle()).toBe('Cozy Farm')

    await user.click(screen.getByAltText('Sky Raiders cover art'))
    expect(featuredTitle()).toBe('Sky Raiders')
  })

  it('does nothing when the featured cover itself is clicked', async () => {
    const user = setup()

    await user.click(screen.getByAltText('Sky Raiders cover art'))
    expect(featuredTitle()).toBe('Sky Raiders')
  })

  it('shows only the featured game’s cover to screen readers', () => {
    setup()
    expect(screen.getAllByRole('img').map((img) => img.getAttribute('alt'))).toEqual(['Sky Raiders cover art'])
  })
})

describe('FeaturedCarousel playing by itself', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  // Fake timers let a test jump ahead 5 seconds at once instead of waiting.
  // These tests use fireEvent, which fires one event and nothing else: unlike
  // userEvent, it doesn't wait between steps (which fake timers would freeze),
  // and a click doesn't also move focus into the carousel (which would pause it).
  function setupTimed() {
    vi.useFakeTimers()
    render(<FeaturedCarousel games={games} />)
  }

  // act() tells React the timer's state change happened, so the screen updates.
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
  const carousel = () => screen.getByRole('region', { name: 'Featured games' })

  it('moves to the next game every 5 seconds', () => {
    setupTimed()

    wait(4999)
    expect(featuredTitle()).toBe('Sky Raiders')
    wait(1)
    expect(featuredTitle()).toBe('Cozy Farm')
    wait(5000)
    expect(featuredTitle()).toBe('Dragon Saga')
  })

  it('stops after Pause, and starts again after Play', () => {
    setupTimed()

    click('Pause featured games')
    wait(20000)
    expect(featuredTitle()).toBe('Sky Raiders')

    click('Play featured games')
    wait(5000)
    expect(featuredTitle()).toBe('Cozy Farm')
  })

  it('waits while the pointer is over it', () => {
    setupTimed()

    fireEvent.mouseEnter(carousel())
    wait(20000)
    expect(featuredTitle()).toBe('Sky Raiders')

    fireEvent.mouseLeave(carousel())
    wait(5000)
    expect(featuredTitle()).toBe('Cozy Farm')
  })

  it('waits while keyboard focus is inside it', () => {
    setupTimed()
    const next = screen.getByRole('button', { name: 'Next game' })

    act(() => next.focus())
    wait(20000)
    expect(featuredTitle()).toBe('Sky Raiders')

    // Moving between its own buttons still counts as inside.
    act(() => screen.getByRole('button', { name: 'Previous game' }).focus())
    wait(20000)
    expect(featuredTitle()).toBe('Sky Raiders')

    act(() => screen.getByRole('button', { name: 'Previous game' }).blur())
    wait(5000)
    expect(featuredTitle()).toBe('Cozy Farm')
  })

  it('gives the full 5 seconds again after someone picks a game', () => {
    setupTimed()

    wait(4000)
    click('Show Dragon Saga')
    wait(4999)
    expect(featuredTitle()).toBe('Dragon Saga')
    wait(1)
    expect(featuredTitle()).toBe('Sky Raiders')
  })

  it('doesn’t announce games it moves to by itself, only ones people choose', () => {
    setupTimed()
    const caption = () => screen.getByRole('heading', { level: 2 }).closest('[aria-live]')

    expect(caption()).toHaveAttribute('aria-live', 'off')
    click('Pause featured games')
    expect(caption()).toHaveAttribute('aria-live', 'polite')
  })

  it('starts paused for people who ask their system for less motion', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(prefers-reduced-motion: reduce)' }))
    setupTimed()

    expect(screen.getByRole('button', { name: 'Play featured games' })).toBeInTheDocument()
    wait(20000)
    expect(featuredTitle()).toBe('Sky Raiders')
  })
})
