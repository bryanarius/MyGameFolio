import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from './App'

// These tests use the app logged out, which shows the sample collection. Swap
// the sample for the four test games, so editing the demo data can't break
// them. vi.mock runs before the imports above, which is why the factory loads
// the fixtures itself instead of using an import from the top of the file.
vi.mock('./data/sampleCollection', async () => ({
  sampleCollection: (await import('./test/fixtures')).testCollection,
}))

type TabLabel = 'All' | 'Playing' | 'Completed' | 'Backlog' | 'Dropped'

// MemoryRouter keeps the URL in memory, so each test can start on any page.
function renderApp(path = '/collection') {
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

// Each card has its own dropdowns too, so look for filters only inside the filter group.
function filter(name: 'Genre' | 'Platform') {
  return within(screen.getByRole('group', { name: 'Filter collection' })).getByLabelText(name)
}

// The footer repeats the header's links, so navigate with the header's.
function header() {
  return within(screen.getByRole('banner'))
}

function statusTabs() {
  return within(screen.getByRole('group', { name: 'Filter by status' }))
}

// A tab's name includes its count, like "Dropped 2".
function statusTab(label: TabLabel) {
  return statusTabs().getByRole('button', { name: new RegExp(`^${label} \\d+$`) })
}

// Reads a stat tile's number by its label: <dt>Playing</dt><dd>2</dd>.
// The Gaming DNA page still has stat tiles.
function statValue(label: string) {
  const term = screen.getAllByRole('term').find((element) => element.textContent === label)
  return term?.nextElementSibling?.textContent
}

// Genre and Platform are behind the Filters button, as they are for a real user.
async function openFilters(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /^Filters/ }))
}

describe('App layout', () => {
  it('shows the page heading with All selected', () => {
    renderApp()

    expect(screen.getByRole('heading', { level: 1, name: 'My collection' })).toBeInTheDocument()
    expect(statusTab('All')).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows the count on every status chip, and the summary under the heading', () => {
    renderApp()

    expect(statusTab('All')).toHaveAccessibleName('All 4')
    expect(statusTab('Playing')).toHaveAccessibleName('Playing 1')
    expect(statusTab('Completed')).toHaveAccessibleName('Completed 1')
    expect(statusTab('Backlog')).toHaveAccessibleName('Backlog 1')
    expect(statusTab('Dropped')).toHaveAccessibleName('Dropped 1')
    expect(screen.getByText(/^4 games/)).toBeInTheDocument()
  })

  it('hides Genre and Platform behind Filters, which counts the ones that are set', async () => {
    const user = userEvent.setup()
    renderApp()

    const button = screen.getByRole('button', { name: 'Filters' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('group', { name: 'Filter collection' })).not.toBeInTheDocument()

    await user.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    await user.selectOptions(filter('Genre'), 'RPG')
    expect(button).toHaveAccessibleName('Filters · 1')
  })
})

describe('App filtering', () => {
  it('shows every game at first', () => {
    renderApp()
    expect(visibleTitles()).toHaveLength(4)
    expect(screen.getByText('Showing 4 of 4 games')).toBeInTheDocument()
  })

  it('narrows the list when a status tab is chosen, and marks only that tab as pressed', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(statusTab('Dropped'))

    expect(statusTabs().getAllByRole('button', { pressed: true })).toEqual([statusTab('Dropped')])
    expect(visibleTitles()).toEqual(['Night Run'])
  })

  it('announces the new count to screen readers', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(statusTab('Dropped'))

    expect(screen.getByRole('status')).toHaveTextContent('Showing 1 of 4 games')
  })

  it('keeps the other filters when one changes', async () => {
    const user = userEvent.setup()
    renderApp()
    await openFilters(user)

    await user.click(statusTab('Playing'))
    await user.selectOptions(filter('Platform'), 'PC')
    // Cozy Farm is on PC too, but it's in the backlog.
    expect(visibleTitles()).toEqual(['Sky Raiders'])

    await user.selectOptions(filter('Genre'), 'Shooter')
    expect(statusTab('Playing')).toHaveAttribute('aria-pressed', 'true')
    expect(filter('Platform')).toHaveValue('PC')
    expect(visibleTitles()).toEqual(['Sky Raiders'])
  })

  it('shows every game again when each filter goes back to "All"', async () => {
    const user = userEvent.setup()
    renderApp()
    await openFilters(user)

    await user.click(statusTab('Dropped'))
    expect(visibleTitles()).toHaveLength(1)
    await user.click(statusTab('All'))
    expect(visibleTitles()).toHaveLength(4)

    await user.selectOptions(filter('Genre'), 'RPG')
    expect(visibleTitles()).toHaveLength(1)
    await user.selectOptions(filter('Genre'), 'All genres')
    expect(visibleTitles()).toHaveLength(4)

    await user.selectOptions(filter('Platform'), 'Switch')
    expect(visibleTitles()).toHaveLength(2)
    await user.selectOptions(filter('Platform'), 'All platforms')
    expect(visibleTitles()).toHaveLength(4)
  })

  it('shows a message and a Clear filters button when nothing matches', async () => {
    const user = userEvent.setup()
    renderApp()
    await openFilters(user)

    await user.selectOptions(filter('Genre'), 'RPG')
    await user.click(statusTab('Dropped'))

    expect(screen.getByText('No games match these filters.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(visibleTitles()).toHaveLength(4)
    expect(filter('Genre')).toHaveValue('')
    expect(statusTab('All')).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('App rating and status', () => {
  it('keeps a new rating after it is chosen', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.selectOptions(screen.getByLabelText('Rating for Cozy Farm'), '9')

    expect(screen.getByLabelText('Rating for Cozy Farm')).toHaveValue('9')
  })

  it('clears a rating', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.selectOptions(screen.getByLabelText('Rating for Sky Raiders'), 'Not rated')

    expect(screen.getByLabelText('Rating for Sky Raiders')).toHaveValue('')
  })

  it('moves a game between status tabs and updates every count', async () => {
    const user = userEvent.setup()
    renderApp()

    // Start Cozy Farm too, so two games are playing.
    await user.selectOptions(screen.getByLabelText('Status for Cozy Farm'), 'playing')
    await user.click(statusTab('Playing'))
    expect(visibleTitles()).toEqual(['Cozy Farm', 'Sky Raiders'])

    // Changing Sky Raiders to Completed removes it from the "Playing" view.
    await user.selectOptions(screen.getByLabelText('Status for Sky Raiders'), 'completed')
    expect(visibleTitles()).toEqual(['Cozy Farm'])

    expect(statusTab('Playing')).toHaveAccessibleName('Playing 1')
    expect(statusTab('Completed')).toHaveAccessibleName('Completed 2')
    expect(statusTab('Backlog')).toHaveAccessibleName('Backlog 0')

    await user.click(statusTab('Completed'))
    expect(visibleTitles()).toContain('Sky Raiders')
  })
})

describe('App keyboard focus', () => {
  it('moves focus to the results count when a card leaves the current view', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(statusTab('Playing'))
    await user.selectOptions(screen.getByLabelText('Status for Sky Raiders'), 'completed')

    expect(screen.getByRole('status')).toHaveFocus()
  })

  it('leaves focus on the dropdown when the card stays in view', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.selectOptions(screen.getByLabelText('Status for Sky Raiders'), 'completed')

    expect(screen.getByLabelText('Status for Sky Raiders')).toHaveFocus()
  })

  it('moves focus to the results count after clearing filters', async () => {
    const user = userEvent.setup()
    renderApp()
    await openFilters(user)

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

    await user.selectOptions(screen.getByLabelText('Rating for Cozy Farm'), '10')
    await user.selectOptions(screen.getByLabelText('Status for Cozy Farm'), 'completed')
    await user.click(header().getByRole('link', { name: 'Gaming DNA' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Your Gaming DNA' })).toBeInTheDocument()
    expect(statValue('Completed')).toBe('2')
    expect(statValue('Average rating')).toBe('8.0') // (8 + 10 + 10 + 4) / 4 rated games
  })

  it('keeps changes after going to another page and back', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.selectOptions(screen.getByLabelText('Rating for Cozy Farm'), '10')
    await user.click(header().getByRole('link', { name: 'Gaming DNA' }))
    await user.click(header().getByRole('link', { name: 'My collection' }))

    expect(screen.getByLabelText('Rating for Cozy Farm')).toHaveValue('10')
  })

  it('sets the browser tab title for each page', async () => {
    const user = userEvent.setup()
    renderApp()
    expect(document.title).toBe('My collection | MyGameFolio')

    await user.click(header().getByRole('link', { name: 'Gaming DNA' }))
    expect(document.title).toBe('Gaming DNA | MyGameFolio')
  })

  it('shows a 404 page with a link home for an unknown URL', async () => {
    const user = userEvent.setup()
    renderApp('/nope')

    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Go to My Collection' }))
    expect(visibleTitles()).toHaveLength(4)
  })
})

describe('App landing page', () => {
  it('greets logged-out visitors at /, with ways in', async () => {
    const user = userEvent.setup()
    renderApp('/')

    // The closing panel repeats these links, so look inside the hero.
    const hero = within(screen.getByRole('region', { name: 'Play more of what you love.' }))
    expect(hero.getByRole('link', { name: 'Get Started' })).toHaveAttribute('href', '/signup')

    await user.click(hero.getByRole('link', { name: 'Explore Games' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Discover Games' })).toBeInTheDocument()
  })

  it('ends with one more invitation to sign up', () => {
    renderApp('/')

    const panel = within(screen.getByRole('region', { name: 'Make every game part of your story.' }))
    expect(panel.getByRole('link', { name: 'Get Started' })).toHaveAttribute('href', '/signup')
    expect(panel.getByRole('link', { name: 'Explore Games' })).toHaveAttribute('href', '/discover')
    // The fanned covers are decoration, hidden from screen readers.
    expect(panel.queryByRole('img')).not.toBeInTheDocument()
  })

  it('takes the logo back to the landing page', async () => {
    const user = userEvent.setup()
    renderApp('/gaming-dna')

    await user.click(header().getByRole('link', { name: 'MyGameFolio' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Play more of what you love.' })).toBeInTheDocument()
  })
})

describe('App sorting', () => {
  it('shows the most recently added games first by default', () => {
    renderApp()

    expect(screen.getByLabelText('Sort')).toHaveValue('added')
    expect(visibleTitles()).toEqual(['Cozy Farm', 'Sky Raiders', 'Dragon Saga', 'Night Run'])
  })

  it('sorts the filtered games, and keeps the sort when filters are cleared', async () => {
    const user = userEvent.setup()
    renderApp()
    await openFilters(user)

    await user.selectOptions(filter('Platform'), 'Switch')
    await user.selectOptions(screen.getByLabelText('Sort'), 'Highest rated')
    // Unrated games go last.
    expect(visibleTitles()).toEqual(['Dragon Saga', 'Cozy Farm'])

    await user.click(statusTab('Dropped'))
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(screen.getByLabelText('Sort')).toHaveValue('rating')
    expect(visibleTitles()).toEqual(['Dragon Saga', 'Sky Raiders', 'Night Run', 'Cozy Farm'])
  })

  it('moves a game to its new place when its rating changes', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.selectOptions(screen.getByLabelText('Sort'), 'Highest rated')
    expect(visibleTitles().at(-1)).toBe('Cozy Farm')

    // A 10 ties with Dragon Saga, and ties go in title order, so Cozy Farm is first.
    await user.selectOptions(screen.getByLabelText('Rating for Cozy Farm'), '10')
    expect(visibleTitles()[0]).toBe('Cozy Farm')
    expect(screen.getByLabelText('Rating for Cozy Farm')).toHaveFocus()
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
    expect(screen.getByText('Showing 3 of 3 games')).toHaveFocus()
  })
})
