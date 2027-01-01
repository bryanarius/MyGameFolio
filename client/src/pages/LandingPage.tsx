import { Link, Navigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { ClosingCallToAction } from '../components/ClosingCallToAction'
import { LandingHeroArt } from '../components/LandingHeroArt'
import { LandingTaste } from '../components/LandingTaste'
import { TrendingSection } from '../components/TrendingSection'
import { usePageTitle } from '../hooks/usePageTitle'
import { useTrending } from '../hooks/useTrending'
import './LandingPage.css'

// The home page for visitors who aren't signed in. Signed-in users have no use
// for it, so they go straight to their collection.
export function LandingPage() {
  usePageTitle('Track and discover games')
  const { user } = useAuth()
  // Loaded here, not in each section, so the hero and Trending now share one
  // request. (Hooks run before the early return below, as React requires.)
  const trending = useTrending()
  // The hero's backdrop moves through the first four.
  const heroGames = trending.state.status === 'success' ? trending.state.games.slice(0, 4) : []

  // Shown at once, even while the server is still saying who's signed in: a
  // sleeping server can take up to a minute to answer, and most visitors here
  // aren't signed in. A signed-in user sees it briefly, then moves on.
  // replace: the redirect takes the place of "/" in the history, so Back
  // doesn't return here and bounce straight back again.
  if (user) return <Navigate to="/collection" replace />

  return (
    <main className="landing">
      {/* Full width, with trending games' screenshots behind it once they load. */}
      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="landing-hero-inner">
          <h1 id="landing-title">Play more of what you love.</h1>
          <p className="landing-hero-text">
            Keep every game you play in one place, rate it, and see what your ratings say about your taste.
          </p>
          <div className="landing-actions">
            <Link className="button-primary" to="/signup">
              Start your collection
            </Link>
            <Link className="button-secondary" to="/discover">
              Browse games
            </Link>
          </div>
        </div>
        {/* After the text, so screen readers reach the headline first; the
            CSS still puts the art behind it. */}
        {heroGames.length > 0 && <LandingHeroArt games={heroGames} />}
      </section>

      {/* Trending now and the ending sit in the page's usual width; the
          ratings band between them runs the full width, like the hero. */}
      <div className="page landing-sections">
        <TrendingSection state={trending.state} retry={trending.retry} />
      </div>
      <LandingTaste />
      <div className="page landing-sections">
        <ClosingCallToAction />
      </div>
    </main>
  )
}
