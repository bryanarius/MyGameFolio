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
  it('sums up the collection in a sentence and three numbers', () => {
    render(<GamingDnaPage collection={testCollection} isSample />, { wrapper: MemoryRouter })

    // The sentence comes from tasteSummary (tested on its own); this checks it's shown.
    expect(screen.getByText(/^You mostly play shooter games/)).toBeInTheDocument()
    const summary = screen.getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling?.textContent])
    expect(summary).toEqual([
      ['games tracked', '4'],
      // (8 + 10 + 4) / 3 rated games = 7.33…, shown to one decimal place
      ['average rating', '7.3'],
      // 1 completed out of 2 finished with (1 completed, 1 dropped). Playing and
      // backlog games don't count.
      ['completion rate', '50%'],
    ])
  })

  it('shows where the games stand, by status', () => {
    render(<GamingDnaPage collection={testCollection} isSample />, { wrapper: MemoryRouter })

    // One game in each of four statuses; Retired has none, so it's left out.
    expect(itemTexts('Games by status')).toEqual(['Playing 1', 'Completed 1', 'Backlog 1', 'Dropped 1'])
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
    // The platforms chosen, not each game's full list: no PC, though two games are on it.
    expect(itemTexts('Your platforms')).toEqual(['Switch 2 games', 'PS5 1 game'])
    expect(screen.getByText('1 game has no platform chosen yet. Choose one in the game’s Edit window.')).toBeInTheDocument()
  })

  it('asks for platforms when no game has one yet', () => {
    const collection = testCollection.map((entry) => ({ ...entry, platform: null }))
    render(<GamingDnaPage collection={collection} isSample />, { wrapper: MemoryRouter })

    expect(screen.queryByRole('list', { name: 'Your platforms' })).not.toBeInTheDocument()
    expect(
      screen.getByText('Choose the platform you play each game on, in its Edit window, to see them here.'),
    ).toBeInTheDocument()
  })

  it('shows only the top five genres', () => {
    const collection = [
      ...testCollection,
      makeEntry({ id: 'entry-5', game: { igdbId: 105, title: 'Puzzle Box', genres: ['Puzzle'] } }),
    ]
    render(<GamingDnaPage collection={collection} isSample />, { wrapper: MemoryRouter })

    expect(itemTexts('Favorite genres')).toHaveLength(5)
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
    const entry = makeEntry({ rating: null, status: 'completed', platform: 'PC' })
    render(<GamingDnaPage collection={[entry]} isSample />, { wrapper: MemoryRouter })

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
