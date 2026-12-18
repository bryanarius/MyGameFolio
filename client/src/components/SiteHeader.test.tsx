import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { SiteHeader } from './SiteHeader'

describe('SiteHeader', () => {
  it('links only to the current page, because the others are not built yet', () => {
    render(<SiteHeader />)

    const nav = within(screen.getByRole('navigation', { name: 'Main' }))
    const links = nav.getAllByRole('link')

    expect(links).toHaveLength(1)
    expect(links[0]).toHaveAccessibleName('My Collection')
    expect(links[0]).toHaveAttribute('aria-current', 'page')
    expect(nav.getByText('Discover')).toBeInTheDocument()
  })

  it('shows the logo with alt text as the home link', () => {
    render(<SiteHeader />)

    expect(screen.getByRole('link', { name: 'MyGameFolio' })).toContainElement(
      screen.getByRole('img', { name: 'MyGameFolio' }),
    )
  })

  it('never reloads the page, which would erase unsaved ratings', () => {
    render(<SiteHeader />)

    for (const link of screen.getAllByRole('link')) {
      expect(link).toHaveAttribute('href', '#top')
    }
  })
})
