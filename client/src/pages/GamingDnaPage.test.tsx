import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { GamingDnaPage } from './GamingDnaPage'
import { makeEntry, testCollection } from '../test/fixtures'

const itemTexts = (listName: string) =>
  within(screen.getByRole('list', { name: listName }))
    .getAllByRole('listitem')
    .map((item) => item.textContent)

describe('GamingDnaPage', () => {
  it('shows the summary numbers', () => {
    render(<GamingDnaPage collection={testCollection} isSample />, { wrapper: MemoryRouter })

    const summary = screen.getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling?.textContent])
    expect(summary).toEqual([
      ['Games tracked', '4'],
      ['Completed', '1'],
      // 1 completed out of 2 finished with (1 completed, 1 dropped). Playing and
      // backlog games don't count.
      ['Completion rate', '50%'],
      // (8 + 10 + 4) / 3 rated games = 7.33…, shown to one decimal place
      ['Average rating', '7.3'],
    ])
  })

  it('shows genres as a share of games and platforms as a count', () => {
    render(<GamingDnaPage collection={testCollection} isSample />, { wrapper: MemoryRouter })

    // Shooter is in 2 of the 4 games; ties are in alphabetical order.
    expect(itemTexts('Favorite genres')).toEqual([
      'Shooter 50%',
      'Action 25%',
      'Adventure 25%',
      'RPG 25%',
      'Simulation 25%',
    ])
    expect(itemTexts('Your platforms')).toEqual(['PC 2 games', 'PS5 2 games', 'Switch 2 games'])
  })

  it('lists the four highest-rated games in order', () => {
    // Two more rated games, so there are five to choose from: 10, 9, 8, 6 and 4.
    const collection = [
      ...testCollection,
      makeEntry({ id: 'entry-5', rating: 9, game: { igdbId: 105, title: 'Puzzle Box' } }),
      makeEntry({ id: 'entry-6', rating: 6, game: { igdbId: 106, title: 'Tiny Kart' } }),
    ]
    render(<GamingDnaPage collection={collection} isSample />, { wrapper: MemoryRouter })

    const list = within(screen.getByRole('list', { name: 'Top-rated games' }))
    // Night Run (4) is left out, and so is unrated Cozy Farm.
    expect(list.getAllByRole('heading').map((heading) => heading.textContent)).toEqual([
      'Dragon Saga',
      'Puzzle Box',
      'Sky Raiders',
      'Tiny Kart',
    ])
  })

  it('handles a collection with no ratings', () => {
    // Completed, so the completion rate has a value and the only "—" is the rating.
    render(<GamingDnaPage collection={[makeEntry({ rating: null, status: 'completed' })]} isSample />, { wrapper: MemoryRouter })

    expect(screen.getByText('—')).toBeInTheDocument()
    expect(screen.getByText('Rate a few games to see your favorites here.')).toBeInTheDocument()
    expect(itemTexts('Your platforms')[0]).toContain('1 game')
    expect(itemTexts('Your platforms')[0]).not.toContain('games')
  })

  it('shows a message instead of stats for an empty collection', () => {
    render(<GamingDnaPage collection={[]} isSample />, { wrapper: MemoryRouter })

    expect(screen.getByText('Add games to see your stats.')).toBeInTheDocument()
    expect(screen.queryAllByRole('term')).toHaveLength(0)
  })
})
