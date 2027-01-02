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

function renderModal() {
  const user = userEvent.setup()
  const onSave = vi.fn()
  const onClose = vi.fn()
  render(<EditGameModal entry={entry} onSave={onSave} onClose={onClose} />)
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
    await user.click(screen.getByRole('radio', { name: 'PS5' }))
    await user.click(screen.getByRole('radio', { name: 'None' }))
    await user.clear(screen.getByLabelText(/Personal notes/))
    await user.type(screen.getByLabelText(/Personal notes/), 'Done!')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(onSave).toHaveBeenCalledExactlyOnceWith('entry-1', {
      status: 'completed',
      rating: null,
      notes: 'Done!',
      platform: 'PS5',
    })
    expect(dialog.open).toBe(false)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('offers the game’s own platforms, starting with none chosen', () => {
    renderModal()

    const platforms = screen.getByRole('group', { name: /Played on/ })
    expect(within(platforms).getAllByRole('radio').map((radio) => radio.closest('label')?.textContent)).toEqual([
      'Not set',
      'PC',
      'PS5',
    ])
    expect(within(platforms).getByRole('radio', { name: 'Not set' })).toBeChecked()
  })

  it('has no platform choice for a game that lists none', () => {
    render(<EditGameModal entry={makeEntry({ game: { platforms: [] } })} onSave={vi.fn()} onClose={vi.fn()} />)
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
