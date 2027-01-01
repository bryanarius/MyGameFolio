import { Link } from 'react-router'
import './ClosingCallToAction.css'

// The last thing on the landing page: one more invitation to sign up, for
// visitors who scrolled past the hero. Deliberately plain, so the button is
// the only thing to look at.
export function ClosingCallToAction() {
  return (
    <section className="closing-cta" aria-labelledby="closing-cta-title">
      <h2 id="closing-cta-title">Start with the games you already love.</h2>
      <p>It’s free. Add a few favorites, and add more as you play.</p>
      <Link className="button-primary" to="/signup">
        Create your account
      </Link>
    </section>
  )
}
