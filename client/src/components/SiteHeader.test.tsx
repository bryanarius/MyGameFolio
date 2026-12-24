import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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

  // jsdom doesn't apply the CSS, so these check the state the CSS reads
  // (aria-expanded and data-open), not whether the menu is visible.
  describe('phone menu', () => {
    it('opens and closes with the Menu button', async () => {
      const user = userEvent.setup()
      renderHeader()
      const menuButton = screen.getByRole('button', { name: 'Menu' })

      expect(menuButton).toHaveAttribute('aria-expanded', 'false')
      await user.click(menuButton)
      expect(menuButton).toHaveAttribute('aria-expanded', 'true')
      await user.click(menuButton)
      expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    })

    it('closes on Escape and puts focus back on the Menu button', async () => {
      const user = userEvent.setup()
      const nav = renderHeader()
      const menuButton = screen.getByRole('button', { name: 'Menu' })

      await user.click(menuButton)
      nav.getByRole('link', { name: 'Discover' }).focus()
      await user.keyboard('{Escape}')

      expect(menuButton).toHaveAttribute('aria-expanded', 'false')
      expect(menuButton).toHaveFocus()
    })

    it('closes when a link in it is picked', async () => {
      const user = userEvent.setup()
      const nav = renderHeader()
      const menuButton = screen.getByRole('button', { name: 'Menu' })

      await user.click(menuButton)
      await user.click(nav.getByRole('link', { name: 'Gaming DNA' }))

      expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    })
  })
})
