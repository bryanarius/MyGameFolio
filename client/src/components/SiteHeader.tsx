import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, NavLink } from 'react-router'
import { logOut } from '../api/auth'
import logo from '../assets/logo.png'
import { useAuth } from '../auth/AuthContext'
import './SiteHeader.css'

// Only pages that exist: the Backlit design dropped the dimmed "coming soon"
// item, so a link that goes nowhere never sits in the nav.
const NAV_ITEMS = [
  { label: 'Discover', to: '/discover' },
  { label: 'My collection', to: '/collection' },
  { label: 'Gaming DNA', to: '/gaming-dna' },
]

// Link and NavLink change the page without reloading it, so ratings and statuses
// held in React state are kept. NavLink also sets aria-current="page" for us.
//
// On phones the links and account buttons fold into a menu that the Menu button
// opens. They're the same elements on every screen size: the CSS decides
// whether they show in the header or in the menu.
//
// overlay: the header floats over the page's first section (the landing
// hero) instead of sitting above it, with no background of its own.
export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  // While the menu is open, Escape closes it and puts focus back on the Menu
  // button, so a keyboard user is back where they started. The listener is
  // added only while it's open, and removed when it closes.
  useEffect(() => {
    if (!menuOpen) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      menuButtonRef.current?.focus()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [menuOpen])

  // Picking any link in the menu goes to another page, so the menu closes. One
  // handler on the menu catches clicks on every link inside it.
  function handleMenuClick(event: MouseEvent<HTMLElement>) {
    if (event.target instanceof Element && event.target.closest('a')) setMenuOpen(false)
  }

  return (
    // data-* attributes, not extra class names, so the CSS can check both
    // states together: an overlay header gets a background while the phone
    // menu is open, or the menu's links would sit on the artwork.
    <header className="site-header" data-overlay={overlay || undefined} data-menu-open={menuOpen || undefined}>
      <div className="site-header-inner">
        <Link className="logo" to="/">
          <img src={logo} alt="MyGameFolio" width={278} height={58} />
        </Link>

        {/* Only shown on phones. The name stays "Menu"; aria-expanded says
            whether it's open, which is how screen readers expect it. */}
        <button
          ref={menuButtonRef}
          type="button"
          className="menu-button"
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span className="menu-icon" aria-hidden="true" />
          <span className="visually-hidden">Menu</span>
        </button>

        <div id="site-menu" className="site-menu" data-open={menuOpen} onClick={handleMenuClick}>
          <nav aria-label="Main">
            <ul className="nav-links">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} end>
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <AccountArea />
        </div>
      </div>
    </header>
  )
}

// Sign in and Sign up when logged out; the account menu when logged in.
function AccountArea() {
  const { user, checking } = useAuth()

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

  return <AccountMenu displayName={user.displayName} />
}

// The avatar button opens a small panel with your name and Log out (Profile
// joins it later). It's a disclosure, like the phone menu: a button with
// aria-expanded that shows and hides a panel. Not role="menu", which promises
// arrow-key navigation that a two-item panel doesn't need.
//
// On phones the panel is inside the Menu already, so the CSS hides the avatar
// button there and always shows the panel.
function AccountMenu({ displayName }: { displayName: string }) {
  const { setUser } = useAuth()
  const [open, setOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // While it's open: Escape closes it and puts focus back on the avatar, and a
  // click anywhere outside it closes it. Both listeners go when it closes.
  useEffect(() => {
    if (!open) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [open])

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
    <div ref={menuRef} className="account-area account-menu">
      <button
        ref={buttonRef}
        type="button"
        className="avatar-button"
        aria-expanded={open}
        aria-controls="account-panel"
        onClick={() => setOpen(!open)}
      >
        <span className="avatar" aria-hidden="true">
          {displayName.charAt(0).toUpperCase()}
        </span>
        <span className="visually-hidden">Account</span>
      </button>

      <div id="account-panel" className="account-panel" data-open={open}>
        <p className="account-name">{displayName}</p>
        <button className="log-out-button" type="button" onClick={handleLogOut} disabled={loggingOut}>
          {loggingOut ? 'Logging out…' : 'Log out'}
        </button>
      </div>
    </div>
  )
}
