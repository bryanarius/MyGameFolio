import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { LandingTaste } from './LandingTaste'

// Uses the real sample collection, because that's what the section shows.
function renderSection() {
  render(
    <MemoryRouter>
      <LandingTaste />
    </MemoryRouter>,
  )
  return within(screen.getByRole('region', { name: 'Your ratings show your taste.' }))
}

describe('LandingTaste', () => {
  it('shows three sample cards, highest rating first, with the rating in words', () => {
    const section = renderSection()

    const cards = within(section.getByRole('list', { name: 'Sample games' })).getAllByRole('listitem')
    expect(cards).toHaveLength(3)
    expect(within(cards[0]).getByRole('link', { name: 'The Legend of Zelda: Ocarina of Time' })).toHaveAttribute(
      'href',
      '/games/1029',
    )
    // The big number on the art is hidden; screen readers hear it in words.
    expect(cards[0]).toHaveTextContent('Completed, rated 10 out of 10')
    expect(cards[1]).toHaveTextContent('Retired, rated 9 out of 10')
    expect(cards[2]).toHaveTextContent('Playing, rated 8 out of 10')
  })

  it('works out the top four genres from the sample', () => {
    const section = renderSection()

    const genres = within(section.getByRole('list', { name: 'Top genres' })).getAllByRole('listitem')
    // Five of the sample's eight games are Action, and five Adventure: 63% each.
    expect(genres.map((genre) => genre.textContent)).toEqual(['Action 63%', 'Adventure 63%', 'Shooter 38%', 'Horror 13%'])
  })

  it('links to the sample collection', () => {
    const section = renderSection()

    expect(section.getByRole('link', { name: 'Try the sample collection' })).toHaveAttribute('href', '/collection')
  })
})
