import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { CollectionList } from './CollectionList'
import { sampleCollection } from '../data/sampleCollection'

describe('CollectionList', () => {
  it('renders one list item per collection entry', () => {
    render(<CollectionList entries={sampleCollection} />)

    const list = screen.getByRole('list', { name: 'Your collection' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(sampleCollection.length)
  })

  it('shows every game title as a heading', () => {
    render(<CollectionList entries={sampleCollection} />)

    for (const entry of sampleCollection) {
      expect(screen.getByRole('heading', { name: entry.game.title })).toBeInTheDocument()
    }
  })

  it('shows "Not rated" for games without a rating', () => {
    render(<CollectionList entries={sampleCollection} />)

    const unrated = sampleCollection.filter((entry) => entry.rating === null).length
    expect(screen.getAllByText('Not rated')).toHaveLength(unrated)
  })

  it('renders an empty list without crashing', () => {
    render(<CollectionList entries={[]} />)

    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })
})
