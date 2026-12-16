import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

function visibleTitles() {
  const list = screen.queryByRole('list', { name: 'Your collection' })
  if (!list) return []
  return within(list)
    .getAllByRole('heading')
    .map((heading) => heading.textContent)
}

describe('App filtering', () => {
  it('shows all 8 games at first', () => {
    render(<App />)
    expect(visibleTitles()).toHaveLength(8)
    expect(screen.getByText('Showing 8 of 8 games')).toBeInTheDocument()
  })

  it('narrows the list when a filter is chosen', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.selectOptions(screen.getByLabelText('Status'), 'dropped')

    expect(visibleTitles()).toEqual(['007 First Light', 'Grand Theft Auto VI'])
    expect(screen.getByText('Showing 2 of 8 games')).toBeInTheDocument()
  })

  it('shows a message and a Clear filters button when nothing matches', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.selectOptions(screen.getByLabelText('Genre'), 'RPG')
    await user.selectOptions(screen.getByLabelText('Status'), 'dropped')

    expect(screen.getByText('No games match these filters.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(visibleTitles()).toHaveLength(8)
    expect(screen.getByLabelText('Genre')).toHaveValue('')
  })
})
