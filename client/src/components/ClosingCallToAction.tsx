import { Link } from 'react-router'
import type { Game } from '../types/collection'
import { CoverArt } from './CoverArt'
import './ClosingCallToAction.css'

interface ClosingCallToActionProps {
  /** Up to three games, shown as fanned covers: left, middle, right. */
  games: Game[]
}

// The last thing on the landing page: one more invitation to sign up, for
// visitors who scrolled past the hero.
export function ClosingCallToAction({ games }: ClosingCallToActionProps) {
  return (
    <section className="closing-cta" aria-labelledby="closing-cta-title">
      <div className="closing-cta-text">
        <p className="closing-cta-eyebrow">Your journey starts here</p>
        <h2 id="closing-cta-title">Make every game part of your story.</h2>
        <p className="page-description">
          Track your favorites, discover new worlds, and build a collection that grows with you.
        </p>
        <div className="landing-actions">
          <Link className="button-primary" to="/signup">
            Get Started
          </Link>
          <Link className="button-secondary" to="/discover">
            Explore Games
          </Link>
        </div>
        <p className="closing-cta-note">Start with your favorites. Add more as you play.</p>
      </div>

      {/* Decoration only: the covers repeat games shown elsewhere on the page,
          so screen readers skip them. */}
      {games.length > 0 && (
        <div className="closing-cta-art" aria-hidden="true">
          <div className="closing-cta-covers">
            {games.slice(0, 3).map((game) => (
              <div key={game.igdbId} className="closing-cta-cover">
                <CoverArt game={game} />
              </div>
            ))}
          </div>
          <p className="closing-cta-chip">
            <span>✦</span> Make your collection yours
          </p>
        </div>
      )}
    </section>
  )
}
