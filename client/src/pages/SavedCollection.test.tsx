import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '../App'
import type { User } from '../api/auth'
import { AuthProvider } from '../auth/AuthProvider'
import type { CollectionEntry, Game } from '../types/collection'

const sam: User = { id: 'user-1', displayName: 'Sam', email: 'sam@example.com' }

const celeste: Game = {
  igdbId: 26226,
  title: 'Celeste',
  coverUrl: null,
  releaseYear: 2018,
  genres: ['Platform'],
  platforms: ['Switch'],
}

const savedCeleste: CollectionEntry = {
  id: 'entry-1',
  game: celeste,
  status: 'playing',
  rating: 8,
  notes: null,
  addedAt: '2026-12-20T10:00:00.000Z',
}

// A fake server with Sam logged in. Each test can replace how a route answers.
const fetchMock = vi.fn<typeof fetch>()
type Handler = (init?: RequestInit) => Response | Promise<Response>

function fakeServer(routes: Record<string, Handler> = {}) {
  const defaults: Record<string, Handler> = {
    'GET /api/auth/me': () => Response.json({ user: sam }),
    'GET /api/collection': () => Response.json({ entries: [savedCeleste] }),
    'PATCH /api/collection/entry-1': (init) =>
      Response.json({ entry: { ...savedCeleste, ...JSON.parse(String(init?.body)) } }),
    'DELETE /api/collection/entry-1': () => new Response(null, { status: 204 }),
    'POST /api/collection': () =>
      Response.json({ entry: { ...savedCeleste, id: 'entry-2', status: 'backlog', rating: null } }, { status: 201 }),
    'GET /api/games/search': () => Response.json({ games: [celeste] }),
  }
  const handlers = { ...defaults, ...routes }
  fetchMock.mockImplementation(async (input, init) => {
    const path = String(input).split('?')[0]
    const handler = handlers[`${init?.method ?? 'GET'} ${path}`]
    if (!handler) throw new Error(`Unexpected request: ${init?.method ?? 'GET'} ${path}`)
    return handler(init)
  })
}

// The requests sent to one route, with their JSON bodies.
const sent = (method: string, path: string) =>
  fetchMock.mock.calls
    .filter(([input, init]) => String(input).split('?')[0] === path && (init?.method ?? 'GET') === method)
    .map(([, init]) => (init?.body ? JSON.parse(String(init.body)) : undefined))

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function renderAt(path = '/collection') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

describe('a logged-in collection', () => {
  it('loads your saved games instead of the sample', async () => {
    fakeServer()
    renderAt()

    expect(screen.getByRole('status')).toHaveTextContent('Loading your collection…')
    expect(await screen.findByRole('heading', { name: 'Celeste' })).toBeInTheDocument()
    expect(screen.getByText('Showing 1 of 1 games')).toBeInTheDocument()
    expect(screen.queryByText(/sample collection/)).not.toBeInTheDocument()
  })

  it('skips the landing page and goes to your collection', async () => {
    fakeServer()
    renderAt('/')

    expect(await screen.findByRole('heading', { level: 1, name: 'My Collection' })).toBeInTheDocument()
    expect(screen.queryByText('Play more of what you love.')).not.toBeInTheDocument()
  })

  it('shows the landing page without waiting for a sleeping server', () => {
    // A server that never answers, like one still waking up.
    fakeServer({ 'GET /api/auth/me': () => new Promise<Response>(() => {}) })
    renderAt('/')

    expect(screen.getByRole('heading', { level: 1, name: 'Play more of what you love.' })).toBeInTheDocument()
    expect(screen.queryByText('Loading your collection…')).not.toBeInTheDocument()
  })

  it('saves a rating change, showing it straight away', async () => {
    fakeServer()
    const user = renderAt()

    await user.selectOptions(await screen.findByLabelText('Rating for Celeste'), '10')

    expect(screen.getByLabelText('Rating for Celeste')).toHaveValue('10')
    expect(sent('PATCH', '/api/collection/entry-1')).toEqual([{ rating: 10 }])
  })

  it('saves status, rating, and notes from the Edit modal in one request', async () => {
    fakeServer()
    const user = renderAt()

    await user.click(await screen.findByRole('button', { name: 'Edit Celeste' }))
    const dialog = screen.getByRole('dialog', { name: 'Edit Game' })
    await user.click(within(dialog).getByRole('radio', { name: 'Completed' }))
    await user.click(within(dialog).getByRole('radio', { name: '10' }))
    await user.type(within(dialog).getByLabelText(/Personal notes/), '  Beat the summit.  ')
    await user.click(within(dialog).getByRole('button', { name: 'Save Changes' }))

    expect(sent('PATCH', '/api/collection/entry-1')).toEqual([
      { status: 'completed', rating: 10, notes: 'Beat the summit.' },
    ])
    expect(screen.getByText('Beat the summit.')).toBeInTheDocument()
    expect(screen.getByLabelText('Rating for Celeste')).toHaveValue('10')
  })

  it('saves a status change', async () => {
    fakeServer()
    const user = renderAt()

    await user.selectOptions(await screen.findByLabelText('Status for Celeste'), 'completed')

    expect(sent('PATCH', '/api/collection/entry-1')).toEqual([{ status: 'completed' }])
  })

  it('says when a change could not be saved, and goes back to what is saved', async () => {
    fakeServer({ 'PATCH /api/collection/entry-1': () => Response.json({ error: 'Server trouble' }, { status: 500 }) })
    const user = renderAt()

    await user.selectOptions(await screen.findByLabelText('Rating for Celeste'), '3')

    expect(await screen.findByRole('alert')).toHaveTextContent('Server trouble')
    // The reload brings back the saved rating of 8.
    await waitFor(() => expect(screen.getByLabelText('Rating for Celeste')).toHaveValue('8'))

    await user.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('removes a game after asking, and tells the server', async () => {
    fakeServer()
    const user = renderAt()

    await user.click(await screen.findByRole('button', { name: 'Remove Celeste' }))
    await user.click(screen.getByRole('button', { name: 'Yes, remove' }))

    expect(screen.queryByRole('heading', { name: 'Celeste' })).not.toBeInTheDocument()
    expect(screen.getByText(/Your collection is empty/)).toBeInTheDocument()
    expect(sent('DELETE', '/api/collection/entry-1')).toHaveLength(1)
  })

  it('brings a game back if removing it fails', async () => {
    fakeServer({ 'DELETE /api/collection/entry-1': () => Response.json({ error: 'Server trouble' }, { status: 500 }) })
    const user = renderAt()

    await user.click(await screen.findByRole('button', { name: 'Remove Celeste' }))
    await user.click(screen.getByRole('button', { name: 'Yes, remove' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Server trouble')
    expect(await screen.findByRole('heading', { name: 'Celeste' })).toBeInTheDocument()
  })

  it('offers to try again when the collection fails to load', async () => {
    let attempts = 0
    fakeServer({
      'GET /api/collection': () =>
        ++attempts === 1
          ? Response.json({ error: 'Database asleep' }, { status: 503 })
          : Response.json({ entries: [savedCeleste] }),
    })
    const user = renderAt()

    expect(await screen.findByRole('alert')).toHaveTextContent('Database asleep')
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('heading', { name: 'Celeste' })).toBeInTheDocument()
  })

  it('points an empty collection to Discover', async () => {
    fakeServer({ 'GET /api/collection': () => Response.json({ entries: [] }) })
    renderAt()

    expect(await screen.findByText(/Your collection is empty/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Discover games' })).toHaveAttribute('href', '/discover')
  })
})

describe('adding a game while logged in', () => {
  it('sends only the IGDB id, then marks the game as in your collection', async () => {
    fakeServer({ 'GET /api/collection': () => Response.json({ entries: [] }) })
    const user = renderAt('/discover')

    await user.type(await screen.findByLabelText('Search by title'), 'celeste')
    await user.click(await screen.findByRole('button', { name: 'Add Celeste to collection' }))

    expect(await screen.findByRole('button', { name: 'In collection: Celeste' })).toBeInTheDocument()
    expect(sent('POST', '/api/collection')).toEqual([{ igdbId: 26226 }])
  })

  it('shows the server’s message when adding fails', async () => {
    fakeServer({
      'GET /api/collection': () => Response.json({ entries: [] }),
      'POST /api/collection': () =>
        Response.json({ error: 'The game database is unavailable right now.' }, { status: 502 }),
    })
    const user = renderAt('/discover')

    await user.type(await screen.findByLabelText('Search by title'), 'celeste')
    await user.click(await screen.findByRole('button', { name: 'Add Celeste to collection' }))

    expect(await screen.findByText('The game database is unavailable right now.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add Celeste to collection' })).toHaveTextContent('+ Add')
  })
})

describe('the sample banner', () => {
  it('tells a logged-out visitor that changes aren’t saved, on every collection page', async () => {
    for (const path of ['/collection', '/discover', '/gaming-dna']) {
      fakeServer({ 'GET /api/auth/me': () => Response.json({ user: null }) })
      const { unmount } = render(
        <MemoryRouter initialEntries={[path]}>
          <AuthProvider>
            <App />
          </AuthProvider>
        </MemoryRouter>,
      )

      const banner = within(await screen.findByRole('complementary', { name: 'Sample collection' }))
      expect(banner.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login')
      expect(banner.getByRole('link', { name: 'sign up' })).toHaveAttribute('href', '/signup')
      unmount()
    }
  })

  it('isn’t shown on the landing page', () => {
    fakeServer({ 'GET /api/auth/me': () => Response.json({ user: null }) })
    renderAt('/')

    expect(screen.queryByRole('complementary', { name: 'Sample collection' })).not.toBeInTheDocument()
  })

  it('isn’t shown to a logged-in user', async () => {
    fakeServer()
    renderAt()

    expect(await screen.findByRole('heading', { name: 'Celeste' })).toBeInTheDocument()
    expect(screen.queryByRole('complementary', { name: 'Sample collection' })).not.toBeInTheDocument()
  })
})
