import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '../App'
import type { User } from '../api/auth'
import { AuthProvider } from '../auth/AuthProvider'

const sam: User = { id: 'user-1', displayName: 'Sam', email: 'sam@example.com' }

// A fake server: each test says who's logged in at the start and how log-in,
// sign-up and log-out answer.
const fetchMock = vi.fn<typeof fetch>()

function fakeServer({
  currentUser = null as User | null,
  logIn = (): Response => Response.json({ user: sam }),
  signUp = (): Response => Response.json({ user: sam }, { status: 201 }),
} = {}) {
  fetchMock.mockImplementation(async (input) => {
    switch (String(input)) {
      case '/api/auth/me':
        return Response.json({ user: currentUser })
      case '/api/auth/login':
        return logIn()
      case '/api/auth/signup':
        return signUp()
      case '/api/auth/logout':
        return new Response(null, { status: 204 })
      // The cover wall behind the forms.
      case '/api/games/search?page=1&sort=trending':
        return Response.json({ games: [] })
      // A logged-in user's collection loads after signing in; these tests start with none.
      case '/api/collection':
        return Response.json({ entries: [] })
      default:
        throw new Error(`Unexpected request: ${String(input)}`)
    }
  })
}

// What a request sent as its JSON body.
const sentBody = (path: string) =>
  JSON.parse(String(fetchMock.mock.calls.find(([input]) => input === path)![1]!.body))

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

describe('signing in', () => {
  it('sends the details, then shows the collection with your name in the header', async () => {
    fakeServer()
    const user = renderAt('/login')

    await user.type(screen.getByLabelText('Email address'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'correct horse')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('heading', { name: 'My collection' })).toBeInTheDocument()
    expect(screen.getByText('Sam')).toBeInTheDocument()
    expect(sentBody('/api/auth/login')).toEqual({ email: 'sam@example.com', password: 'correct horse' })
  })

  it('shows the server’s message and stays on the form when it fails', async () => {
    fakeServer({ logIn: () => Response.json({ error: 'Email or password is incorrect' }, { status: 401 }) })
    const user = renderAt('/login')

    await user.type(screen.getByLabelText('Email address'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrong horse')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect')
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
  })

  it('shows and hides the password', async () => {
    fakeServer()
    const user = renderAt('/login')
    const password = screen.getByLabelText('Password')

    expect(password).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')
    await user.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(password).toHaveAttribute('type', 'password')
  })

  it('pauses and plays the rolling covers', async () => {
    fakeServer()
    const user = renderAt('/login')

    // The roll itself is CSS; the button switches it with data-paused.
    await user.click(screen.getByRole('button', { name: 'Pause the covers' }))
    expect(screen.getByRole('button', { name: 'Play the covers' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Play the covers' }))
    expect(screen.getByRole('button', { name: 'Pause the covers' })).toBeInTheDocument()
  })

  it('sends someone already logged in to the collection', async () => {
    fakeServer({ currentUser: sam })
    renderAt('/login')

    expect(await screen.findByRole('heading', { name: 'My collection' })).toBeInTheDocument()
  })
})

describe('creating an account', () => {
  it('sends the details and logs the new account in', async () => {
    fakeServer()
    const user = renderAt('/signup')

    await user.type(screen.getByLabelText('Display name'), 'Sam')
    await user.type(screen.getByLabelText('Email address'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'correct horse')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('heading', { name: 'My collection' })).toBeInTheDocument()
    expect(screen.getByText('Sam')).toBeInTheDocument()
    expect(sentBody('/api/auth/signup')).toEqual({
      displayName: 'Sam',
      email: 'sam@example.com',
      password: 'correct horse',
    })
  })

  it('shows the server’s message when the email is taken', async () => {
    fakeServer({
      signUp: () => Response.json({ error: 'An account with that email already exists' }, { status: 409 }),
    })
    const user = renderAt('/signup')

    await user.type(screen.getByLabelText('Display name'), 'Sam')
    await user.type(screen.getByLabelText('Email address'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'correct horse')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('An account with that email already exists')
  })
})

describe('the header', () => {
  it('offers Sign in and Sign up when logged out', async () => {
    fakeServer()
    renderAt('/')

    // The page has its own "Sign up" link too, so look only inside the header.
    const header = within(screen.getByRole('banner'))
    expect(await header.findByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login')
    expect(header.getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/signup')
  })

  it('logs out, then offers Sign in again', async () => {
    fakeServer({ currentUser: sam })
    const user = renderAt('/')

    const account = await screen.findByRole('button', { name: 'Account' })
    await user.click(account)
    expect(account).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Sam')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Log out' }))

    // The sample banner has its own "Sign in" link too, so look only inside the header.
    const header = within(screen.getByRole('banner'))
    expect(await header.findByRole('link', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByText('Sam')).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' })
  })

  // jsdom doesn't apply the CSS, so these check aria-expanded, the state the
  // CSS reads, not whether the panel is visible.
  it('closes the account menu on Escape and puts focus back on the avatar', async () => {
    fakeServer({ currentUser: sam })
    const user = renderAt('/')

    const account = await screen.findByRole('button', { name: 'Account' })
    await user.click(account)
    screen.getByRole('button', { name: 'Log out' }).focus()
    await user.keyboard('{Escape}')

    expect(account).toHaveAttribute('aria-expanded', 'false')
    expect(account).toHaveFocus()
  })

  it('closes the account menu on a click outside it, but not inside it', async () => {
    fakeServer({ currentUser: sam })
    const user = renderAt('/')

    const account = await screen.findByRole('button', { name: 'Account' })
    await user.click(account)
    await user.click(screen.getByText('Sam'))
    expect(account).toHaveAttribute('aria-expanded', 'true')

    await user.click(document.body)
    expect(account).toHaveAttribute('aria-expanded', 'false')
  })
})
