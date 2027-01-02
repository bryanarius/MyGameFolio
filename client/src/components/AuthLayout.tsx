import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import logo from '../assets/logo.png'
import { fetchTrendingPage } from '../api/games'
import { useTrending } from '../hooks/useTrending'
import { WALL_SIZE, wallCovers } from '../lib/wallCovers'
import { PauseIcon, PlayIcon } from './PlayPauseIcons'
import './AuthLayout.css'

// The wall: four columns of five covers, 20 spots, one per game. Covers go in
// rank order across the rows (the most-rated game top left), and each is used
// once: if there are fewer covers than spots, the rest stay empty tiles rather
// than repeating a game. Null (still loading) gives all empty tiles.
const COLUMNS = 4
const PER_COLUMN = WALL_SIZE / COLUMNS
function layOut(covers: string[] | null): (string | null)[][] {
  return Array.from({ length: COLUMNS }, (_, column) =>
    Array.from({ length: PER_COLUMN }, (_, row) => covers?.[row * COLUMNS + column] ?? null),
  )
}

interface AuthLayoutProps {
  /** The big line over the covers. */
  headline: string
  children: ReactNode
}

// The sign-in and sign-up split screen: a wall of trending covers on the left with a
// headline over it, the form on the right. On phones the wall is a short band
// above the form. These pages have no site header.
export function AuthLayout({ headline, children }: AuthLayoutProps) {
  // Trending like the landing page, but the 20-game list, one per spot.
  const { state } = useTrending(fetchTrendingPage)
  const wall = layOut(wallCovers(state))
  const [paused, setPaused] = useState(false)

  return (
    <div className="auth-layout">
      <aside className="auth-art">
        {/* Decoration only, so screen readers skip it. */}
        <div className="auth-wall" aria-hidden="true" data-paused={paused || undefined}>
          {wall.map((column, index) => (
            <div className="auth-wall-column" key={index}>
              {/* The column's covers twice, one after the other: the track
                  slides up (or down) by half its height, where the second copy
                  sits exactly where the first began, so the loop never jumps. */}
              <div className="auth-wall-track">
                {[...column, ...column].map((url, row) =>
                  url ? <img key={row} src={url} alt="" /> : <span key={row} className="auth-wall-tile" />,
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="auth-art-top">
          <Link className="logo" to="/">
            <img src={logo} alt="MyGameFolio" width={278} height={58} />
          </Link>
          <div className="auth-art-actions">
            {/* Moving for longer than five seconds, so there's a way to stop it. */}
            <button
              type="button"
              className="pause-button auth-wall-pause"
              onClick={() => setPaused((was) => !was)}
              aria-label={paused ? 'Play the covers' : 'Pause the covers'}
            >
              {paused ? <PlayIcon /> : <PauseIcon />}
            </button>
            <Link className="auth-back" to="/">
              Back to home
            </Link>
          </div>
        </div>
        <p className="auth-headline">{headline}</p>
      </aside>

      <main className="auth-main">
        <div className="auth-card">{children}</div>
      </main>
    </div>
  )
}
