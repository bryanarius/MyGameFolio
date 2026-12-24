import { Link, Navigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { usePageTitle } from '../hooks/usePageTitle'

// The home page for visitors who aren't signed in. Signed-in users have no use
// for it, so they go straight to their collection.
export function LandingPage() {
  usePageTitle('Track and discover games')
  const { user, checking } = useAuth()

  // Until we know whether someone is signed in, show nothing rather than flash
  // the landing page at a user who is about to be sent away from it.
  if (checking) return null
  // replace: the redirect takes the place of "/" in the history, so Back
  // doesn't return here and bounce straight back again.
  if (user) return <Navigate to="/collection" replace />

  return (
    <main className="page landing">
      <section className="landing-hero" aria-labelledby="landing-title">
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
      </section>
    </main>
  )
}
