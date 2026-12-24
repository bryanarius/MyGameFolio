import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import { logOut } from '../api/auth'
import logo from '../assets/logo.png'
import { useAuth } from '../auth/AuthContext'
import './SiteHeader.css'

// Pages that don't exist yet are shown but not clickable, so the header
// matches the mockups without linking anywhere broken. Version 2 features
// are dimmed, as in the mockups.
const NAV_ITEMS = [
  { label: 'Discover', to: '/discover', comingIn: null },
  { label: 'My Collection', to: '/collection', comingIn: null },
  { label: 'Gaming DNA', to: '/gaming-dna', comingIn: null },
  { label: 'AI Guide (V2)', to: null, comingIn: 'Version 2' },
]

// Link and NavLink change the page without reloading it, so ratings and statuses
// held in React state are kept. NavLink also sets aria-current="page" for us.
export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="logo" to="/">
          <img src={logo} alt="MyGameFolio" width={278} height={58} />
        </Link>

        <nav aria-label="Main">
          <ul className="nav-links">
            {NAV_ITEMS.map((item) => (
              <li key={item.label}>
                {item.to ? (
                  <NavLink to={item.to} end>
                    {item.label}
                  </NavLink>
                ) : (
                  <span
                    className={item.comingIn === 'Version 2' ? 'nav-soon nav-later' : 'nav-soon'}
                    title={`Coming in ${item.comingIn}`}
                  >
                    {item.label}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <AccountArea />
      </div>
    </header>
  )
}

// Sign in and Sign up when logged out; your name and Log out when logged in.
function AccountArea() {
  const { user, checking, setUser } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)

  // Shows nothing until the server has answered, rather than flashing "Sign in"
  // at someone who is logged in.
  if (checking) return <div className="account-area" />

  if (!user) {
    return (
      <div className="account-area">
        <Link className="sign-in-link" to="/login">
          Sign in
        </Link>
        <Link className="sign-up-link" to="/signup">
          Sign up
        </Link>
      </div>
    )
  }

  async function handleLogOut() {
    setLoggingOut(true)
    try {
      await logOut()
      setUser(null)
    } catch {
      // Still logged in on the server, so stay logged in here too. They can try again.
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="account-area profile-pill">
      <span className="avatar" aria-hidden="true">
        {user.displayName.charAt(0).toUpperCase()}
      </span>
      <span className="profile-name">{user.displayName}</span>
      <button className="log-out-button" type="button" onClick={handleLogOut} disabled={loggingOut}>
        {loggingOut ? 'Logging out…' : 'Log out'}
      </button>
    </div>
  )
}
