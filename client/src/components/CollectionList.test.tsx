import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { CollectionList } from './CollectionList'
import { makeEntry, testCollection } from '../test/fixtures'

function renderList(entries = testCollection) {
  const onRatingChange = vi.fn()
  const onStatusChange = vi.fn()
  const onEdit = vi.fn()
  const onRemove = vi.fn()
  render(
    <CollectionList
      entries={entries}
      onRatingChange={onRatingChange}
      onStatusChange={onStatusChange}
      onEdit={onEdit}
      onRemove={onRemove}
    />,
    // The cards link to each game's page, and links need a router.
    { wrapper: MemoryRouter },
  )
  return { onRatingChange, onStatusChange, onEdit, onRemove }
}

describe('CollectionList', () => {
  it('renders one list item per collection entry', () => {
    renderList()
    const list = screen.getByRole('list', { name: 'Your collection' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(testCollection.length)
  })

  it('links each title to the game’s page', () => {
    renderList()
    const [first] = testCollection
    expect(screen.getByRole('link', { name: first.game.title })).toHaveAttribute('href', `/games/${first.game.igdbId}`)
  })

  it('shows every game title as a heading', () => {
    renderList()
    for (const entry of testCollection) {
      expect(screen.getByRole('heading', { name: entry.game.title })).toBeInTheDocument()
    }
  })

  it('shows each game’s current rating, with unrated games on "Not rated"', () => {
    renderList()
    expect(screen.getByLabelText('Rating for Sky Raiders')).toHaveValue('8')
    expect(screen.getByLabelText('Rating for Cozy Farm')).toHaveValue('')
  })

  it('reports rating and status changes with the entry id', async () => {
    const user = userEvent.setup()
    const { onRatingChange, onStatusChange } = renderList()

    await user.selectOptions(screen.getByLabelText('Rating for Cozy Farm'), '6')
    await user.selectOptions(screen.getByLabelText('Status for Cozy Farm'), 'playing')
    await user.selectOptions(screen.getByLabelText('Rating for Sky Raiders'), '')

    expect(onRatingChange).toHaveBeenCalledWith('entry-2', 6)
    expect(onStatusChange).toHaveBeenCalledWith('entry-2', 'playing')
    expect(onRatingChange).toHaveBeenCalledWith('entry-1', null)
  })

  it('offers every status, Retired included', async () => {
    const user = userEvent.setup()
    const { onStatusChange } = renderList()
    const select = screen.getByLabelText('Status for Sky Raiders')

    expect(within(select).getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Playing',
      'Completed',
      'Backlog',
      'Dropped',
      'Retired',
    ])
    await user.selectOptions(select, 'Retired')
    expect(onStatusChange).toHaveBeenCalledWith('entry-1', 'retired')
  })

  it('shows the status badge, and "TBA" when there is no release year', () => {
    renderList([makeEntry({ status: 'dropped', game: { genres: ['Horror', 'Action'], releaseYear: null } })])

    // The status dropdown also contains "Dropped", so ignore its options.
    expect(screen.getByText('Dropped', { ignore: 'option' })).toBeInTheDocument()
    expect(screen.getByText('Horror, Action · TBA')).toBeInTheDocument()
  })

  it('shows only the year when a game has no genres or platforms', () => {
    renderList([makeEntry({ game: { genres: [], platforms: [], releaseYear: 2026 } })])

    expect(screen.getByText('2026')).toBeInTheDocument()
  })

  it('renders an empty list without crashing', () => {
    renderList([])
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })
})

describe('removing a game', () => {
  const [first] = testCollection

  it('asks first, and only removes after "Yes, remove"', async () => {
    const user = userEvent.setup()
    const { onRemove } = renderList()

    await user.click(screen.getByRole('button', { name: `Remove ${first.game.title}` }))
    expect(onRemove).not.toHaveBeenCalled()
    expect(screen.getByText('Remove from your collection?')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Yes, remove' }))
    expect(onRemove).toHaveBeenCalledWith(first.id)
  })

  it('puts focus on Cancel, so Enter can’t remove by accident', async () => {
    const user = userEvent.setup()
    const { onRemove } = renderList()

    await user.click(screen.getByRole('button', { name: `Remove ${first.game.title}` }))
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()

    await user.keyboard('{Enter}')
    expect(onRemove).not.toHaveBeenCalled()
  })

  it('goes back to the Remove button on Cancel, with focus on it', async () => {
    const user = userEvent.setup()
    renderList()

    await user.click(screen.getByRole('button', { name: `Remove ${first.game.title}` }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByText('Remove from your collection?')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: `Remove ${first.game.title}` })).toHaveFocus()
  })
})
