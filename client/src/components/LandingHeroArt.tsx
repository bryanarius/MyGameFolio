import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { fetchGame } from '../api/games'
import { useRotation } from '../hooks/useRotation'
import { screenshotUrl } from '../lib/screenshotUrl'
import type { Game } from '../types/collection'
import { CoverArt } from './CoverArt'
import './LandingHeroArt.css'

// How long each screenshot stays, in milliseconds.
const SLIDE_MS = 7000

// What's known about each game's screenshot, by IGDB id: its URL, or null when
// it has none (or its details failed to load). A game not in here yet hasn't
// been asked about.
type Screenshots = Record<number, string | null>

// The landing hero's backdrop: the first screenshot of each trending game, one
// after another, with a small card naming the game that's showing.
//
// The trending list has covers but no screenshots, so each game's details are
// loaded (the same request its page makes), but only one game ahead: the next
// screenshot loads while the current one shows, and games never reached are
// never asked for. The hero's text doesn't wait for any of it.
export function LandingHeroArt({ games }: { games: Game[] }) {
  const [screenshots, setScreenshots] = useState<Screenshots>({})

  // Derived, not stored: the games whose screenshot has arrived, in order.
  const slides = games.flatMap((game) => {
    const url = screenshots[game.igdbId]
    return url ? [{ game, url }] : []
  })
  const rotation = useRotation(slides.length, SLIDE_MS)
  // at() rather than [ ]: its type says it can be undefined, as it is before anything loads.
  const current = slides.at(rotation.index)

  // The game to load next: the first one after the current game that isn't
  // known to have no screenshot. Before anything has loaded, that's the first.
  const from = current ? games.indexOf(current.game) : -1
  const next = games.find((game, position) => position > from && screenshots[game.igdbId] !== null)
  const toLoad = next && !(next.igdbId in screenshots) ? next : undefined

  useEffect(() => {
    if (!toLoad) return
    const controller = new AbortController()
    const remember = (url: string | null) => {
      if (!controller.signal.aborted) setScreenshots((known) => ({ ...known, [toLoad.igdbId]: url }))
    }
    fetchGame(toLoad.igdbId, controller.signal)
      // The 1080p size: the hero is far bigger than the gallery it was saved for.
      .then((game) => {
        const screenshot = game?.screenshots[0]
        remember(screenshot ? screenshotUrl(screenshot, 't_1080p') : null)
      })
      // A game that fails is skipped, like one with no screenshots: it's only decoration.
      .catch(() => remember(null))
    return () => controller.abort()
  }, [toLoad])

  if (!current) return null

  return (
    <>
      {/* Every loaded screenshot is in the page, stacked, so the next one has
          already downloaded when its turn comes; only the current one is
          visible. Decoration: the link below names the game. */}
      {slides.map((slide) => (
        <img
          key={slide.game.igdbId}
          className="landing-hero-backdrop"
          src={slide.url}
          alt=""
          data-active={slide === current || undefined}
        />
      ))}
      <div className="landing-hero-credit">
        <div className="landing-hero-credit-row">
          {slides.length > 1 && rotation.canPlay && (
            <button
              type="button"
              className="landing-hero-pause"
              onClick={rotation.toggle}
              aria-label={rotation.playing ? 'Pause the screenshots' : 'Play the screenshots'}
            >
              {rotation.playing ? <PauseIcon /> : <PlayIcon />}
            </button>
          )}
          <NowShowing game={current.game} />
        </div>
      </div>
    </>
  )
}

// A small card in the hero's corner: the cover, title and genres of the game
// on screen, all one link to its page. The covers and genres come with the
// trending list, so this needs no requests of its own.
function NowShowing({ game }: { game: Game }) {
  const genres = game.genres.slice(0, 2).join(', ')
  return (
    // aria-label: read as one phrase, instead of the separate bits of text
    // run together ("On screenValheimRPG, Adventure").
    <Link className="now-showing" to={`/games/${game.igdbId}`} aria-label={`On screen: ${game.title}`}>
      {/* key is on this inner part, not the link: a new key makes React replace
          the element, which replays the fade-in. Replacing the link itself
          would throw away keyboard focus every time the game changes. */}
      <span key={game.igdbId} className="now-showing-inner">
        <span className="now-showing-cover">
          <CoverArt game={game} />
        </span>
        <span className="now-showing-text">
          <span className="now-showing-label">On screen</span>
          <span className="now-showing-title">{game.title}</span>
          {genres && <span className="now-showing-genres">{genres}</span>}
        </span>
      </span>
    </Link>
  )
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
      <rect x="3" y="2" width="3.5" height="12" rx="1" fill="currentColor" />
      <rect x="9.5" y="2" width="3.5" height="12" rx="1" fill="currentColor" />
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
      <path d="M4 2.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 4 2.5Z" fill="currentColor" />
    </svg>
  )
}
