import { Link } from 'react-router'
import './SampleBanner.css'

// Shown above the collection pages to visitors who aren't signed in. The sample
// works like the real thing, so without this it's easy to miss that nothing is saved.
export function SampleBanner() {
  return (
    <aside className="sample-banner" aria-label="Sample collection">
      <p>
        <strong>You’re looking at a sample collection.</strong> Changes last until you refresh.{' '}
        <Link to="/login">Sign in</Link> or <Link to="/signup">sign up</Link> to keep your own.
      </p>
    </aside>
  )
}
