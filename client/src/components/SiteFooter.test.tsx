import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { User } from '../api/auth'
import { AuthContext } from '../auth/AuthContext'
import { SiteFooter } from './SiteFooter'

const sam: User = { id: 'user-1', displayName: 'Sam', email: 'sam@example.com' }

function renderFooter(user: User | null) {
  render(
    <AuthContext value={{ user, checking: false, setUser: () => {} }}>
      <MemoryRouter>
        <SiteFooter />
      </MemoryRouter>
    </AuthContext>,
  )
  return within(screen.getByRole('navigation', { name: 'Footer' }))
}

describe('SiteFooter', () => {
  it('links to each page, and to Sign in when logged out', () => {
    const nav = renderFooter(null)

    expect(nav.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/discover',
      '/collection',
      '/gaming-dna',
      '/login',
    ])
  })

  it('leaves out Sign in when logged in', () => {
    const nav = renderFooter(sam)

    expect(nav.queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument()
  })

  it('takes the logo back to the landing page', () => {
    renderFooter(null)

    expect(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'MyGameFolio' })).toHaveAttribute(
      'href',
      '/',
    )
  })
})
