import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from './App'

type TabLabel = 'All Games' | 'Playing' | 'Completed' | 'Backlog' | 'Dropped'

// MemoryRouter keeps the URL in memory, so each test can start on any page.
function renderApp(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

function visibleTitles() {
  const list = screen.queryByRole('list', { name: 'Your collection' })
  if (!list) return []
  return within(list)
    .getAllByRole('heading')
    .map((heading) => heading.textContent)
}

// Each card has its own dropdowns too, so look for filters only inside the filter bar.
function filter(name: 'Genre' | 'Platform') {
  return within(screen.getByRole('group', { name: 'Filter collection' })).getByLabelText(name)
}

function statusTabs() {
  return within(screen.getByRole('group', { name: 'Filter by status' }))
}

// A tab's name includes its count, like "Dropped 2".
function statusTab(label: TabLabel) {
  return statusTabs().getByRole('button', { name: new RegExp(`^${label} \\d+$`) })
}

// Reads a stat tile's number by its label: <dt>Playing</dt><dd>2</dd>.
function statValue(label: string) {
  const term = screen.getAllByRole('term').find((element) => element.textContent === label)
  return term?.nextElementSibling?.textContent
}

describe('App layout', () => {
  it('shows the page heading with All Games selected', () => {
    renderApp()

    expect(screen.getByRole('heading', { level: 1, name: 'My Collection' })).toBeInTheDocument()
    expect(statusTab('All Games')).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows the right number on every stat tile', () => {
    renderApp()

    expect(statValue('Games saved')).toBe('8')
    expect(statValue('Playing')).toBe('2')
    expect(statValue('Completed')).toBe('2')
    expect(statValue('Backlog')).toBe('2')
    expect(statValue('Dropped')).toBe('2')
  })
})

describe('App filtering', () => {
  it('shows all 8 games at first', () => {
    renderApp()
    expect(visibleTitles()).toHaveLength(8)
    expect(screen.getByText('Showing 8 of 8 games')).toBeInTheDocument()
  })

  it('narrows the list when a status tab is chosen, and marks only that tab as pressed', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(statusTab('Dropped'))

    expect(statusTabs().getAllByRole('button', { pressed: true })).toEqual([statusTab('Dropped')])
    expect(visibleTitles()).toEqual(['007 First Light', 'Grand Theft Auto VI'])
  })

  it('announces the new count to screen readers', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(statusTab('Dropped'))

    expect(screen.getByRole('status')).toHaveTextContent('Showing 2 of 8 games')
  })

  it('keeps the other filters when one changes', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(statusTab('Playing'))
    await user.selectOptions(filter('Platform'), 'Switch')
    expect(visibleTitles()).toEqual(['Fortnite'])

    await user.selectOptions(filter('Genre'), 'Shooter')
    expect(statusTab('Playing')).toHaveAttribute('aria-pressed', 'true')
    expect(filter('Platform')).toHaveValue('Switch')
    expect(visibleTitles()).toEqual(['Fortnite'])
  })

  it('shows every game again when each filter goes back to "All"', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(statusTab('Dropped'))
    expect(visibleTitles()).toHaveLength(2)
    await user.click(statusTab('All Games'))
    expect(visibleTitles()).toHaveLength(8)

    await user.selectOptions(filter('Genre'), 'RPG')
    expect(visibleTitles()).toHaveLength(1)
    await user.selectOptions(filter('Genre'), 'All genres')
    expect(visibleTitles()).toHaveLength(8)

    await user.selectOptions(filter('Platform'), 'Switch')
    expect(visibleTitles()).toHaveLength(2)
    await user.selectOptions(filter('Platform'), 'All platforms')
    expect(visibleTitles()).toHaveLength(8)
  })

  it('shows a message and a Clear filters button when nothing matches', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.selectOptions(filter('Genre'), 'RPG')
    await user.click(statusTab('Dropped'))

    expect(screen.getByText('No games match these filters.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(visibleTitles()).toHaveLength(8)
    expect(filter('Genre')).toHaveValue('')
    expect(statusTab('All Games')).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('App rating and status', () => {
  it('keeps a new rating after it is chosen', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.selectOptions(screen.getByLabelText('Rating for Pragmata'), '9')

    expect(screen.getByLabelText('Rating for Pragmata')).toHaveValue('9')
  })

  it('clears a rating', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.selectOptions(screen.getByLabelText('Rating for Fortnite'), 'Not rated')

    expect(screen.getByLabelText('Rating for Fortnite')).toHaveValue('')
  })

  it('moves a game between status tabs and updates every count', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(statusTab('Playing'))
    expect(visibleTitles()).toEqual(['Resident Evil Requiem', 'Fortnite'])

    // Changing Fortnite to Completed removes it from the "Playing" view.
    await user.selectOptions(screen.getByLabelText('Status for Fortnite'), 'completed')
    expect(visibleTitles()).toEqual(['Resident Evil Requiem'])

    expect(statusTab('Playing')).toHaveAccessibleName('Playing 1')
    expect(statusTab('Completed')).toHaveAccessibleName('Completed 3')
    expect(statValue('Playing')).toBe('1')
    expect(statValue('Completed')).toBe('3')
    expect(statValue('Games saved')).toBe('8')

    await user.click(statusTab('Completed'))
    expect(visibleTitles()).toContain('Fortnite')
  })
})

describe('App keyboard focus', () => {
  it('moves focus to the results count when a card leaves the current view', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(statusTab('Playing'))
    await user.selectOptions(screen.getByLabelText('Status for Fortnite'), 'completed')

    expect(screen.getByRole('status')).toHaveFocus()
  })

  it('leaves focus on the dropdown when the card stays in view', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.selectOptions(screen.getByLabelText('Status for Fortnite'), 'completed')

    expect(screen.getByLabelText('Status for Fortnite')).toHaveFocus()
  })

  it('moves focus to the results count after clearing filters', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.selectOptions(filter('Genre'), 'RPG')
    await user.click(statusTab('Dropped'))
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(screen.getByRole('status')).toHaveFocus()
  })
})

describe('App navigation', () => {
  it('shows a changed rating and status on the Gaming DNA page', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.selectOptions(screen.getByLabelText('Rating for Pragmata'), '10')
    await user.selectOptions(screen.getByLabelText('Status for Pragmata'), 'completed')
    await user.click(screen.getByRole('link', { name: 'Gaming DNA' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Your Gaming DNA' })).toBeInTheDocument()
    expect(statValue('Completed')).toBe('3')
    expect(statValue('Average rating')).toBe('7.9') // 55 over 7 rated games
  })

  it('keeps changes after going to another page and back', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.selectOptions(screen.getByLabelText('Rating for Pragmata'), '10')
    await user.click(screen.getByRole('link', { name: 'Gaming DNA' }))
    await user.click(screen.getByRole('link', { name: 'MyGameFolio' }))

    expect(screen.getByLabelText('Rating for Pragmata')).toHaveValue('10')
  })

  it('sets the browser tab title for each page', async () => {
    const user = userEvent.setup()
    renderApp()
    expect(document.title).toBe('My Collection | MyGameFolio')

    await user.click(screen.getByRole('link', { name: 'Gaming DNA' }))
    expect(document.title).toBe('Gaming DNA | MyGameFolio')
  })

  it('shows a 404 page with a link home for an unknown URL', async () => {
    const user = userEvent.setup()
    renderApp('/nope')

    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Go to My Collection' }))
    expect(visibleTitles()).toHaveLength(8)
  })
})

describe('App sorting', () => {
  it('shows the most recently added games first by default', () => {
    renderApp()

    expect(screen.getByLabelText('Sort by')).toHaveValue('added')
    expect(visibleTitles().slice(0, 2)).toEqual(['Resident Evil Requiem', 'Pragmata'])
  })

  it('sorts the filtered games, and keeps the sort when filters are cleared', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.selectOptions(filter('Platform'), 'Switch')
    await user.selectOptions(screen.getByLabelText('Sort by'), 'Highest rated')
    expect(visibleTitles()).toEqual(['The Legend of Zelda: Ocarina of Time', 'Fortnite'])

    await user.click(statusTab('Dropped'))
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(screen.getByLabelText('Sort by')).toHaveValue('rating')
    expect(visibleTitles()[0]).toBe('The Legend of Zelda: Ocarina of Time')
  })

  it('moves a game to its new place when its rating changes', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.selectOptions(screen.getByLabelText('Sort by'), 'Highest rated')
    expect(visibleTitles().slice(-2)).toEqual(['Marvel’s Wolverine', 'Pragmata'])

    await user.selectOptions(screen.getByLabelText('Rating for Pragmata'), '10')
    expect(visibleTitles()[0]).toBe('Pragmata')
    expect(screen.getByLabelText('Rating for Pragmata')).toHaveFocus()
  })
})

describe('App removing a game (logged out)', () => {
  it('takes it out of the sample collection, and moves focus to the count', async () => {
    const user = userEvent.setup()
    renderApp()
    const [first] = visibleTitles()

    await user.click(screen.getByRole('button', { name: `Remove ${first}` }))
    await user.click(screen.getByRole('button', { name: 'Yes, remove' }))

    expect(visibleTitles()).not.toContain(first)
    expect(screen.getByText('Showing 7 of 7 games')).toHaveFocus()
  })
})
