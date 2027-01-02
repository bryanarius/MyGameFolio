import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { CollectionList } from './CollectionList'
import { makeEntry, testCollection } from '../test/fixtures'
import { card, editGame } from '../test/collectionHelpers'

function renderList(entries = testCollection) {
  const onEdit = vi.fn()
  const onRemove = vi.fn()
  render(
    <CollectionList entries={entries} collection={entries} onEdit={onEdit} onRemove={onRemove} />,
    // The cards link to each game's page, and links need a router.
    { wrapper: MemoryRouter },
  )
  return { onEdit, onRemove }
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

  it('shows every game title as a heading, naming its card', () => {
    renderList()
    for (const entry of testCollection) {
      expect(card(entry.game.title)).toContainElement(screen.getByRole('heading', { name: entry.game.title }))
    }
  })

  it('shows the status, and tells screen readers the rating', () => {
    renderList()
    // Sky Raiders is Playing and rated 8; Cozy Farm is in the Backlog, unrated.
    expect(card('Sky Raiders')).toHaveTextContent('Playing, rated 8 out of 10')
    expect(card('Cozy Farm')).toHaveTextContent('Backlog, not rated')
  })

  it('shows the rating on the cover only for rated games', () => {
    renderList([makeEntry({ id: 'a', rating: 7, game: { title: 'Rated' } }), makeEntry({ id: 'b', rating: null, game: { title: 'Unrated' } })])

    expect(within(screen.getByRole('button', { name: 'Edit Rated' })).getByText('7')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit Unrated' })).not.toHaveTextContent(/\d/)
  })

  it('opens the Edit modal from the cover, and reports the save with the entry id', async () => {
    const user = userEvent.setup()
    const { onEdit } = renderList()

    await editGame(user, 'Cozy Farm', { status: 'Playing', rating: 6 })

    expect(onEdit).toHaveBeenCalledWith('entry-2', { status: 'playing', rating: 6, notes: '', playedOn: ['Switch'] })
  })

  it('renders an empty list without crashing', () => {
    renderList([])
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })
})

describe('removing a game from the Edit modal', () => {
  const [first] = testCollection

  async function openRemove(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole('button', { name: `Edit ${first.game.title}` }))
    const dialog = within(screen.getByRole('dialog', { name: 'Edit game' }))
    await user.click(dialog.getByRole('button', { name: 'Remove from collection' }))
    return dialog
  }

  it('asks first, and only removes after "Yes, remove"', async () => {
    const user = userEvent.setup()
    const { onRemove } = renderList()

    const dialog = await openRemove(user)
    expect(onRemove).not.toHaveBeenCalled()
    expect(dialog.getByText(`Remove ${first.game.title} from your collection?`)).toBeInTheDocument()

    await user.click(dialog.getByRole('button', { name: 'Yes, remove' }))
    expect(onRemove).toHaveBeenCalledWith(first.id)
  })

  it('puts focus on "Keep it", so Enter can’t remove by accident', async () => {
    const user = userEvent.setup()
    const { onRemove } = renderList()

    const dialog = await openRemove(user)
    expect(dialog.getByRole('button', { name: 'Keep it' })).toHaveFocus()

    await user.keyboard('{Enter}')
    expect(onRemove).not.toHaveBeenCalled()
  })

  it('goes back to the Remove button on "Keep it", with focus on it', async () => {
    const user = userEvent.setup()
    renderList()

    const dialog = await openRemove(user)
    await user.click(dialog.getByRole('button', { name: 'Keep it' }))

    expect(dialog.queryByText(/from your collection\?/)).not.toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Remove from collection' })).toHaveFocus()
  })
})
