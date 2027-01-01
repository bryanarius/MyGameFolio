import { Link, Navigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { ClosingCallToAction } from '../components/ClosingCallToAction'
import { LandingHeroArt } from '../components/LandingHeroArt'
import { TrendingSection } from '../components/TrendingSection'
import { sampleCollection } from '../data/sampleCollection'
import { usePageTitle } from '../hooks/usePageTitle'
import { useTrending } from '../hooks/useTrending'
import type { Game } from '../types/collection'
import './LandingPage.css'

// The landing page's pictures come from the sample collection, which already
// has their covers. A game missing from the sample is skipped instead of
// breaking the page.
function sampleGames(ids: number[]): Game[] {
  return ids.flatMap((id) => {
    const entry = sampleCollection.find(({ game }) => game.igdbId === id)
    return entry ? [entry.game] : []
  })
}

// The closing panel's fanned covers, left to right: Zelda, Resident Evil Requiem, GTA VI.
const closingGames = sampleGames([1029, 347668, 52189])

// The home page for visitors who aren't signed in. Signed-in users have no use
// for it, so they go straight to their collection.
export function LandingPage() {
  usePageTitle('Track and discover games')
  const { user } = useAuth()
  // Loaded here, not in each section, so the hero and Trending now share one
  // request. (Hooks run before the early return below, as React requires.)
  const trending = useTrending()
  const heroGame = trending.state.status === 'success' ? trending.state.games[0] : undefined

  // Shown at once, even while the server is still saying who's signed in: a
  // sleeping server can take up to a minute to answer, and most visitors here
  // aren't signed in. A signed-in user sees it briefly, then moves on.
  // replace: the redirect takes the place of "/" in the history, so Back
  // doesn't return here and bounce straight back again.
  if (user) return <Navigate to="/collection" replace />

  return (
    <main className="landing">
      {/* Full width, with a trending game's screenshot behind it once it loads. */}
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
            CSS still puts the art behind it. key: a different game starts fresh. */}
        {heroGame && <LandingHeroArt key={heroGame.igdbId} game={heroGame} />}
      </section>

      <div className="page landing-sections">
        <TrendingSection state={trending.state} retry={trending.retry} />
        <ClosingCallToAction games={closingGames} />
      </div>
    </main>
  )
}
