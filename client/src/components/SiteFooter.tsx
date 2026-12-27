import { Link } from 'react-router'
import logo from '../assets/logo.png'
import { useAuth } from '../auth/AuthContext'
import './SiteFooter.css'

const FOOTER_LINKS = [
  { label: 'Discover', to: '/discover' },
  { label: 'My Collection', to: '/collection' },
  { label: 'Gaming DNA', to: '/gaming-dna' },
]

// At the bottom of every page that has the site header. Its own <nav>, labelled
// "Footer", so screen readers can tell it apart from the header's "Main" one.
export function SiteFooter() {
  const { user } = useAuth()

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-brand">
          <Link className="footer-logo" to="/">
            <img src={logo} alt="MyGameFolio" width={278} height={58} />
          </Link>
          <p>Your games. Your story.</p>
        </div>

        <nav aria-label="Footer">
          <ul className="footer-links">
            {FOOTER_LINKS.map((link) => (
              <li key={link.to}>
                <Link to={link.to}>{link.label}</Link>
              </li>
            ))}
            {/* Someone already signed in has no use for it. */}
            {!user && (
              <li>
                <Link to="/login">Sign in</Link>
              </li>
            )}
          </ul>
        </nav>

        <p className="footer-credit">© MyGameFolio · Made for players.</p>
      </div>
    </footer>
  )
}
