import { Link } from 'react-router'
import type { TrendingState } from '../hooks/useTrending'
import type { Game } from '../types/collection'
import { CoverLink, TitleLink } from './GameLinks'
import './TrendingSection.css'

// As many placeholders as the server sends games, so the page doesn't jump
// when the real covers arrive.
const PLACEHOLDER_COUNT = 8

// "Survival horror · Adventure": the first two genres, or the year if IGDB has none.
function describe(game: Game): string {
  if (game.genres.length > 0) return game.genres.slice(0, 2).join(' · ')
  return game.releaseYear ? String(game.releaseYear) : ''
}

interface TrendingSectionProps {
  state: TrendingState
  retry: () => void
}

// The landing page's "Trending Right Now": real games from IGDB, picked by the
// server. The page loads them (useTrending) and passes them in, because the
// hero uses the same list.
export function TrendingSection({ state, retry }: TrendingSectionProps) {

  return (
    <section className="trending" aria-labelledby="trending-title">
      <div className="trending-header">
        <div>
          <h2 id="trending-title">Trending Right Now</h2>
          <p className="page-description">Explore games worth adding to your collection.</p>
        </div>
        <Link className="trending-all" to="/discover">
          View all games <span aria-hidden="true">↗</span>
        </Link>
      </div>

      {state.status === 'loading' && (
        <>
          {/* Screen readers hear this; everyone else sees the placeholder cards. */}
          <p className="visually-hidden" role="status">
            Loading trending games…
          </p>
          <ul className="trending-grid" aria-hidden="true">
            {Array.from({ length: PLACEHOLDER_COUNT }, (_, index) => (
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
          <ul className="trending-grid">
            {state.games.map((game) => (
              <li key={game.igdbId} className="game-card">
                <CoverLink game={game} />
                <h3>
                  <TitleLink game={game} />
                </h3>
                <p className="trending-meta">{describe(game)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-state">
            <p>No trending games right now. Search for one on the Discover page instead.</p>
          </div>
        ))}
    </section>
  )
}
