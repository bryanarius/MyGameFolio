import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { GamingDnaPage } from './GamingDnaPage'
import { sampleCollection } from '../data/sampleCollection'

const itemTexts = (listName: string) =>
  within(screen.getByRole('list', { name: listName }))
    .getAllByRole('listitem')
    .map((item) => item.textContent)

describe('GamingDnaPage', () => {
  it('shows the summary numbers', () => {
    render(<GamingDnaPage collection={sampleCollection} isSample />)

    const summary = screen.getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling?.textContent])
    expect(summary).toEqual([
      ['Games tracked', '8'],
      ['Completed', '2'],
      ['Completion rate', '25%'],
      ['Average rating', '7.5'],
    ])
  })

  it('shows genres as a share of games and platforms as a count', () => {
    render(<GamingDnaPage collection={sampleCollection} isSample />)

    expect(itemTexts('Favorite genres')).toEqual([
      'Action 63%',
      'Adventure 63%',
      'Shooter 38%',
      'Horror 13%',
      'RPG 13%',
    ])
    expect(itemTexts('Your platforms')).toEqual([
      'PS5 7 games',
      'Xbox Series X|S 6 games',
      'PC 5 games',
      'Switch 2 games',
    ])
  })

  it('lists the four highest-rated games in order', () => {
    render(<GamingDnaPage collection={sampleCollection} isSample />)

    const list = within(screen.getByRole('list', { name: 'Top-rated games' }))
    expect(list.getAllByRole('heading').map((heading) => heading.textContent)).toEqual([
      'The Legend of Zelda: Ocarina of Time',
      'Marvel Rivals',
      'Resident Evil Requiem',
      'Fortnite',
    ])
  })

  it('handles a collection with no ratings', () => {
    render(<GamingDnaPage collection={[{ ...sampleCollection[0], rating: null }]} isSample />)

    expect(screen.getByText('—')).toBeInTheDocument()
    expect(screen.getByText('Rate a few games to see your favorites here.')).toBeInTheDocument()
    expect(itemTexts('Your platforms')[0]).toContain('1 game')
    expect(itemTexts('Your platforms')[0]).not.toContain('games')
  })

  it('shows a message instead of stats for an empty collection', () => {
    render(<GamingDnaPage collection={[]} isSample />)

    expect(screen.getByText('Add games to see your stats.')).toBeInTheDocument()
    expect(screen.queryAllByRole('term')).toHaveLength(0)
  })
})
