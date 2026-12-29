import { Link, Navigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { ClosingCallToAction } from '../components/ClosingCallToAction'
import { FeaturedCarousel } from '../components/FeaturedCarousel'
import { TrendingSection } from '../components/TrendingSection'
import { sampleCollection } from '../data/sampleCollection'
import { usePageTitle } from '../hooks/usePageTitle'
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

// The design's featured games, in order: GTA VI first, so Marvel's Wolverine
// (the last) and Zelda (the next) show on either side of it.
const featuredGames = sampleGames([52189, 1029, 168667])
// The closing panel's fanned covers, left to right: Zelda, Resident Evil Requiem, GTA VI.
const closingGames = sampleGames([1029, 347668, 52189])

// The home page for visitors who aren't signed in. Signed-in users have no use
// for it, so they go straight to their collection.
export function LandingPage() {
  usePageTitle('Track and discover games')
  const { user } = useAuth()

  // Shown at once, even while the server is still saying who's signed in: a
  // sleeping server can take up to a minute to answer, and most visitors here
  // aren't signed in. A signed-in user sees it briefly, then moves on.
  // replace: the redirect takes the place of "/" in the history, so Back
  // doesn't return here and bounce straight back again.
  if (user) return <Navigate to="/collection" replace />

  return (
    <main className="page landing">
      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="landing-hero-text">
          <p className="breadcrumb">The home for your gaming journey</p>
          <h1 id="landing-title">Play more of what you love.</h1>
          <p className="page-description">
            Keep track of your gaming journey, explore new worlds, and discover the games that fit your taste.
          </p>
          <div className="landing-actions">
            <Link className="button-primary" to="/signup">
              Get Started
            </Link>
            <Link className="button-secondary" to="/discover">
              Explore Games
            </Link>
          </div>
        </div>
        {featuredGames.length > 0 && <FeaturedCarousel games={featuredGames} />}
      </section>
      <TrendingSection />
      <ClosingCallToAction games={closingGames} />
    </main>
  )
}
