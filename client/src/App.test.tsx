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

// Each card also has a "Status" dropdown, so look for filters only inside the filter bar.
function filter(name: 'Genre' | 'Platform' | 'Status') {
  return within(screen.getByRole('group', { name: 'Filter collection' })).getByLabelText(name)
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

    await user.selectOptions(filter('Status'), 'dropped')

    expect(visibleTitles()).toEqual(['007 First Light', 'Grand Theft Auto VI'])
    expect(screen.getByText('Showing 2 of 8 games')).toBeInTheDocument()
  })

  it('shows a message and a Clear filters button when nothing matches', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.selectOptions(filter('Genre'), 'RPG')
    await user.selectOptions(filter('Status'), 'dropped')

    expect(screen.getByText('No games match these filters.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(visibleTitles()).toHaveLength(8)
    expect(filter('Genre')).toHaveValue('')
  })
})

describe('App rating and status', () => {
  it('keeps a new rating after it is chosen', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.selectOptions(screen.getByLabelText('Rating for Pragmata'), '9')

    expect(screen.getByLabelText('Rating for Pragmata')).toHaveValue('9')
  })

  it('moves a game between status filters when its status changes', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.selectOptions(filter('Status'), 'playing')
    expect(visibleTitles()).toEqual(['Resident Evil Requiem', 'Fortnite'])

    // Changing Fortnite to Completed removes it from the "Playing" view.
    await user.selectOptions(screen.getByLabelText('Status for Fortnite'), 'completed')
    expect(visibleTitles()).toEqual(['Resident Evil Requiem'])

    await user.selectOptions(filter('Status'), 'completed')
    expect(visibleTitles()).toContain('Fortnite')
  })
})
