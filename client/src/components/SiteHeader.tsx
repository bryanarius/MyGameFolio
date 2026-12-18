import logo from '../assets/logo.png'

// Pages that don't exist yet are shown but not clickable, so the header
// matches the mockups without linking anywhere broken. Version 2 features
// are dimmed, as in the mockups.
const NAV_ITEMS = [
  { label: 'Discover', current: false, comingIn: 'M3' },
  { label: 'My Collection', current: true, comingIn: null },
  { label: 'Gaming DNA', current: false, comingIn: 'M2' },
  { label: 'AI Guide (V2)', current: false, comingIn: 'Version 2' },
]

// "#top" scrolls to the top without reloading. Until there's a router (and
// saved collections), a real "/" link would reload and erase unsaved changes.
export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <a className="logo" href="#top">
          <img src={logo} alt="MyGameFolio" width={278} height={58} />
        </a>

        <nav aria-label="Main">
          <ul className="nav-links">
            {NAV_ITEMS.map((item) => (
              <li key={item.label}>
                {item.current ? (
                  <a href="#top" aria-current="page">
                    {item.label}
                  </a>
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

        {/* Accounts arrive in M3; until then this is a placeholder, not a menu. */}
        <div className="profile-pill" title="Accounts arrive in M3">
          <span className="avatar" aria-hidden="true">
            M
          </span>
          <span className="profile-name">My Profile</span>
          <svg className="chevron" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </header>
  )
}
