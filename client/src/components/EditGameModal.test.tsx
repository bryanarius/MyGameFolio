import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { makeEntry } from '../test/fixtures'
import { MAX_NOTES_LENGTH } from '../lib/updateCollection'
import { EditGameModal } from './EditGameModal'

const entry = makeEntry({
  id: 'entry-1',
  status: 'playing',
  rating: 8,
  notes: 'Chapter 4.',
  game: { platforms: ['PC', 'PS5'] },
})

function renderModal(modalEntry = entry, collection = [modalEntry]) {
  const user = userEvent.setup()
  const onSave = vi.fn()
  const onClose = vi.fn()
  render(<EditGameModal entry={modalEntry} collection={collection} onSave={onSave} onClose={onClose} />)
  return { user, onSave, onClose, dialog: screen.getByRole('dialog', { name: 'Edit game' }) as HTMLDialogElement }
}

describe('EditGameModal', () => {
  it('opens as a modal dialog, filled in with the entry’s current values', () => {
    const { dialog } = renderModal()

    expect(dialog.open).toBe(true)
    expect(screen.getByRole('heading', { name: entry.game.title })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Playing' })).toBeChecked()
    expect(screen.getByRole('radio', { name: '8' })).toBeChecked()
    expect(screen.getByLabelText(/Personal notes/)).toHaveValue('Chapter 4.')
    expect(screen.getByText(`10 / ${MAX_NOTES_LENGTH} characters`)).toBeInTheDocument()
  })

  it('saves all the changes together, then closes', async () => {
    const { user, onSave, onClose, dialog } = renderModal()

    await user.click(screen.getByRole('radio', { name: 'Completed' }))
    await user.click(screen.getByRole('checkbox', { name: 'PS5' }))
    await user.click(screen.getByRole('checkbox', { name: 'PC' }))
    await user.click(screen.getByRole('radio', { name: 'None' }))
    await user.clear(screen.getByLabelText(/Personal notes/))
    await user.type(screen.getByLabelText(/Personal notes/), 'Done!')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(onSave).toHaveBeenCalledExactlyOnceWith('entry-1', {
      status: 'completed',
      rating: null,
      notes: 'Done!',
      playedOn: ['PS5', 'PC'],
    })
    expect(dialog.open).toBe(false)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('offers the game’s own platforms, with none ticked when there’s nothing to go on', () => {
    renderModal()

    const platforms = within(screen.getByRole('group', { name: /Played on/ })).getAllByRole('checkbox')
    expect(platforms.map((box) => box.closest('label')?.textContent)).toEqual(['PC', 'PS5'])
    expect(platforms.filter((box) => (box as HTMLInputElement).checked)).toHaveLength(0)
  })

  it('ticks the platforms already chosen', () => {
    renderModal(makeEntry({ game: { platforms: ['PC', 'PS5', 'Switch'] }, playedOn: ['PC', 'Switch'] }))

    expect(screen.getByRole('checkbox', { name: 'PC' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'PS5' })).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Switch' })).toBeChecked()
  })

  it('ticks your usual platform when none is chosen, as a suggestion until Save', async () => {
    const elsewhere = makeEntry({ id: 'entry-2', game: { igdbId: 2, platforms: ['PS5'] }, playedOn: ['PS5'] })
    const { user, onSave } = renderModal(entry, [entry, elsewhere])

    expect(screen.getByRole('checkbox', { name: 'PS5' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'PC' })).not.toBeChecked()

    // Unticking it saves none.
    await user.click(screen.getByRole('checkbox', { name: 'PS5' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(onSave.mock.calls[0][1].playedOn).toEqual([])
  })

  it('has no platform choice for a game that lists none', () => {
    renderModal(makeEntry({ game: { platforms: [] } }))
    expect(screen.queryByRole('group', { name: /Played on/ })).not.toBeInTheDocument()
  })

  it('changes nothing on Cancel', async () => {
    const { user, onSave, onClose } = renderModal()

    await user.click(screen.getByRole('radio', { name: 'Dropped' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onSave).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes without saving from the × button, or when the browser closes it (Escape)', async () => {
    const { user, onSave, onClose, dialog } = renderModal()
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledOnce()

    dialog.showModal()
    dialog.close()
    expect(onClose).toHaveBeenCalledTimes(2)
    expect(onSave).not.toHaveBeenCalled()
  })

  it('counts the characters as you type, and stops at the limit', async () => {
    const { user } = renderModal()
    const notes = screen.getByLabelText(/Personal notes/)

    await user.type(notes, ' Boss next.')
    expect(screen.getByText(`21 / ${MAX_NOTES_LENGTH} characters`)).toBeInTheDocument()
    expect(notes).toHaveAttribute('maxLength', String(MAX_NOTES_LENGTH))
  })
})
