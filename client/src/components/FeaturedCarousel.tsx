import { useEffect, useState, type FocusEvent } from 'react'
import type { Game } from '../types/collection'
import { CoverArt } from './CoverArt'
import './FeaturedCarousel.css'

interface FeaturedCarouselProps {
  /** At least one game. */
  games: Game[]
}

type Slot = 'main' | 'before' | 'after' | 'hidden'

const AUTOPLAY_MS = 5000

// matchMedia reads the same setting as the CSS @media rule. It's missing in
// some test environments, so check that it exists first.
const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Where a game sits, from how many places after the current game it is. Adding
// count before % keeps it from going negative, so the last game counts as one
// place before the first: the list wraps around in both directions.
function slotFor(i: number, index: number, count: number): Slot {
  const offset = (i - index + count) % count
  if (offset === 0) return 'main'
  if (offset === 1) return 'after'
  if (offset === count - 1) return 'before'
  return 'hidden'
}

// The landing page's featured games: one large cover in the middle, with the
// games before and after it peeking out on either side. Every game has its own
// cover, and React only changes which slot each one is in. The CSS gives each
// slot a position and animates the change, so covers slide to their new places
// instead of swapping instantly.
//
// It moves on by itself every few seconds. Anything that moves by itself needs
// a way to stop it (WCAG 2.2.2), so there's a Pause button, and it also waits
// while someone is pointing at it or using it with the keyboard.
export function FeaturedCarousel({ games }: FeaturedCarouselProps) {
  const [index, setIndex] = useState(0)
  // Which way the last move went. With few games, one cover has to cross from
  // one side to the other; the CSS uses this to send that cover behind the rest.
  const [direction, setDirection] = useState<'next' | 'previous'>('next')
  const count = games.length

  // Two different reasons to stop: the visitor chose Pause (or asked their
  // system for less motion), or they're pointing at or inside the carousel.
  const [playing, setPlaying] = useState(() => !prefersReducedMotion())
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const running = playing && !hovered && !focused && count > 1

  function show(newIndex: number, newDirection: 'next' | 'previous') {
    setIndex(newIndex)
    setDirection(newDirection)
  }

  // One timer for one move. Because index is a dependency, any move (by the
  // timer or by a click) clears the old timer and starts a fresh one, so the
  // visitor always gets the full time to look at the new game.
  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => {
      setIndex((index + 1) % count)
      setDirection('next')
    }, AUTOPLAY_MS)
    return () => clearTimeout(timer)
  }, [running, index, count])

  // Focus moving between the carousel's own buttons fires blur then focus, so
  // only count it as leaving when focus goes somewhere outside the carousel.
  function handleBlur(event: FocusEvent<HTMLElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
  }
  const current = games[index]
  const details = [current.releaseYear ?? 'TBA', ...current.genres.slice(0, 2)].join(' · ')

  return (
    <section
      className="featured"
      aria-roledescription="carousel"
      aria-label="Featured games"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={handleBlur}
    >
      <div className="featured-covers" data-direction={direction}>
        {games.map((game, i) => {
          const slot = slotFor(i, index, count)
          return (
            // The key is the game, so each cover stays the same element as it
            // moves between slots. That's what lets CSS animate the move. Only
            // the main cover is shown to screen readers; the caption names it.
            //
            // Clicking a side cover features that game. It's a shortcut for the
            // mouse and touch: the arrows and dots do the same for keyboards and
            // screen readers, so the covers aren't buttons as well.
            <div
              key={game.igdbId}
              className="featured-cover"
              data-slot={slot}
              aria-hidden={slot !== 'main'}
              onClick={
                slot === 'before' || slot === 'after'
                  ? () => show(i, slot === 'after' ? 'next' : 'previous')
                  : undefined
              }
            >
              <CoverArt game={game} />
            </div>
          )
        })}
      </div>

      {/* Screen readers announce a new game when someone changes it, but not
          while it moves by itself, or they'd be interrupted every few seconds.
          The inner key makes the text fade in again for each game. */}
      <div className="featured-caption" aria-live={running ? 'off' : 'polite'}>
        <div key={current.igdbId} className="featured-caption-text">
          <p className="breadcrumb">Featured game</p>
          <h2>{current.title}</h2>
          <p>{details}</p>
        </div>
      </div>

      <div className="featured-controls">
        <button type="button" onClick={() => show((index - 1 + count) % count, 'previous')} aria-label="Previous game">
          ‹
        </button>
        <div className="featured-dots">
          {games.map((game, i) => (
            <button
              key={game.igdbId}
              type="button"
              className="featured-dot"
              onClick={() => show(i, i > index ? 'next' : 'previous')}
              aria-label={`Show ${game.title}`}
              aria-pressed={i === index}
            />
          ))}
        </div>
        <button type="button" onClick={() => show((index + 1) % count, 'next')} aria-label="Next game">
          ›
        </button>
        <button
          type="button"
          className="featured-play"
          onClick={() => setPlaying(!playing)}
          aria-label={playing ? 'Pause featured games' : 'Play featured games'}
        >
          {playing ? '❚❚' : '▶'}
        </button>
      </div>
    </section>
  )
}
