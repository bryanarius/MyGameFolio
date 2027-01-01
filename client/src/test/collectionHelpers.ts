import { screen, within } from '@testing-library/react'
import type { userEvent } from '@testing-library/user-event'

type User = ReturnType<typeof userEvent.setup>

// A collection card, found by its title: each card is an <article> named by
// its heading.
export function card(title: string) {
  return screen.getByRole('article', { name: title })
}

// Edits a game the way a visitor does: press its cover, change the status
// and/or rating in the Edit modal, then Save. rating: null picks "None".
export async function editGame(
  user: User,
  title: string,
  changes: { status?: 'Playing' | 'Completed' | 'Backlog' | 'Dropped' | 'Retired'; rating?: number | null },
) {
  await user.click(screen.getByRole('button', { name: `Edit ${title}` }))
  const dialog = within(screen.getByRole('dialog', { name: 'Edit Game' }))
  if (changes.status) await user.click(dialog.getByRole('radio', { name: changes.status }))
  if (changes.rating !== undefined) {
    await user.click(dialog.getByRole('radio', { name: changes.rating === null ? 'None' : String(changes.rating) }))
  }
  await user.click(dialog.getByRole('button', { name: 'Save Changes' }))
}

// Removes a game through its Edit modal, confirming when asked.
export async function removeGame(user: User, title: string) {
  await user.click(screen.getByRole('button', { name: `Edit ${title}` }))
  const dialog = within(screen.getByRole('dialog', { name: 'Edit Game' }))
  await user.click(dialog.getByRole('button', { name: 'Remove from collection' }))
  await user.click(dialog.getByRole('button', { name: 'Yes, remove' }))
}
