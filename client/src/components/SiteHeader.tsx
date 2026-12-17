// Pages that don't exist yet are shown but not clickable, so the header
// matches the mockups without linking anywhere broken.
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
          MyGame<span>Folio</span>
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
                  <span className="nav-soon" title={`Coming in ${item.comingIn}`}>
                    {item.label}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="profile-pill">
          <span className="avatar" aria-hidden="true">
            M
          </span>
          My Profile
        </div>
      </div>
    </header>
  )
}
