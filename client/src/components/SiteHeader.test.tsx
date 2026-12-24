import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { SiteHeader } from './SiteHeader'

function renderHeader(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <SiteHeader />
    </MemoryRouter>,
  )
  return within(screen.getByRole('navigation', { name: 'Main' }))
}

describe('SiteHeader', () => {
  it('links only to pages that exist', () => {
    const nav = renderHeader()

    expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Discover',
      'My Collection',
      'Gaming DNA',
    ])
    expect(nav.getByText('AI Guide (V2)')).toBeInTheDocument()
  })

  it.each([
    ['/collection', 'My Collection'],
    ['/discover', 'Discover'],
    ['/gaming-dna', 'Gaming DNA'],
  ])('marks only the current page on %s', (path, current) => {
    const nav = renderHeader(path)

    expect(nav.getAllByRole('link', { current: 'page' }).map((link) => link.textContent)).toEqual([current])
  })

  it('shows the logo with alt text as the home link', () => {
    renderHeader()

    const home = screen.getByRole('link', { name: 'MyGameFolio' })
    expect(home).toHaveAttribute('href', '/')
    expect(home).toContainElement(screen.getByRole('img', { name: 'MyGameFolio' }))
  })
})
