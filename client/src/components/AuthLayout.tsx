import type { ReactNode } from 'react'
import { Link } from 'react-router'
import logo from '../assets/logo.png'
import './AuthLayout.css'

interface AuthLayoutProps {
  kicker: string
  headline: ReactNode
  blurb: string
  children: ReactNode
}

// The split screen from the sign-in and sign-up mockups: a welcome panel on the
// left, the form on the right. These pages have no site header.
export function AuthLayout({ kicker, headline, blurb, children }: AuthLayoutProps) {
  return (
    <div className="auth-layout">
      <aside className="auth-welcome">
        <div className="auth-welcome-top">
          <Link className="logo" to="/">
            <img src={logo} alt="MyGameFolio" width={278} height={58} />
          </Link>
          <Link className="auth-back" to="/">
            ← Back to home
          </Link>
        </div>
        <div className="auth-welcome-text">
          <p className="auth-kicker">{kicker}</p>
          <p className="auth-headline">{headline}</p>
          <p className="auth-blurb">{blurb}</p>
        </div>
        <p className="auth-tagline">Play · Track · Discover</p>
      </aside>

      <main className="auth-main">
        <div className="auth-card">{children}</div>
        <footer className="auth-footer">MyGameFolio · Your games. Your story.</footer>
      </main>
    </div>
  )
}
