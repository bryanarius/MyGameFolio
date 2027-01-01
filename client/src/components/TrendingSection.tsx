import { Link } from 'react-router'
import type { TrendingState } from '../hooks/useTrending'
import type { Game } from '../types/collection'
import { CoverLink, TitleLink } from './GameLinks'
import './TrendingSection.css'

// One row of six covers, as in the design. The server sends a few more; the
// rest are on Discover, behind "Browse all games". The placeholders match, so
// the page doesn't jump when the real covers arrive.
const SHOWN = 6

// "Shooter, Racing": the first two genres, or the year if IGDB has none.
function describe(game: Game): string {
  if (game.genres.length > 0) return game.genres.slice(0, 2).join(', ')
  return game.releaseYear ? String(game.releaseYear) : ''
}

interface TrendingSectionProps {
  state: TrendingState
  retry: () => void
}

// The landing page's "Trending now": real games from IGDB, picked by the
// server. The page loads them (useTrending) and passes them in, because the
// hero uses the same list.
export function TrendingSection({ state, retry }: TrendingSectionProps) {

  return (
    <section className="trending" aria-labelledby="trending-title">
      <div className="trending-header">
        <h2 id="trending-title">Trending now</h2>
        <Link className="trending-all" to="/discover">
          Browse all games
        </Link>
      </div>

      {state.status === 'loading' && (
        <>
          {/* Screen readers hear this; everyone else sees the placeholder cards. */}
          <p className="visually-hidden" role="status">
            Loading trending games…
          </p>
          <ul className="trending-grid" aria-hidden="true">
            {Array.from({ length: SHOWN }, (_, index) => (
              <li key={index} className="trending-placeholder">
                <div className="trending-placeholder-cover" />
                <div className="trending-placeholder-line" />
                <div className="trending-placeholder-line trending-placeholder-line-short" />
              </li>
            ))}
          </ul>
        </>
      )}

      {state.status === 'error' && (
        <div className="empty-state" role="alert">
          <p>{state.message}</p>
          <button type="button" onClick={retry}>
            Try again
          </button>
        </div>
      )}

      {state.status === 'success' &&
        (state.games.length > 0 ? (
          // An ordered list: it's a ranking, so screen readers announce each
          // game's place ("1 of 6"). The "#1" badges are only for the eye:
          // they're inside the cover link, which screen readers skip.
          <ol className="trending-grid">
            {state.games.slice(0, SHOWN).map((game, index) => (
              <li key={game.igdbId} className="game-card">
                <CoverLink game={game}>
                  <span className="trending-rank">#{index + 1}</span>
                </CoverLink>
                <h3>
                  <TitleLink game={game} />
                </h3>
                <p className="trending-meta">{describe(game)}</p>
              </li>
            ))}
          </ol>
        ) : (
          <div className="empty-state">
            <p>No trending games right now. Search for one on the Discover page instead.</p>
          </div>
        ))}
    </section>
  )
}
