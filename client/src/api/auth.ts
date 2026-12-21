// Matches the server's User (server/src/auth/user.ts).
export interface User {
  id: string
  displayName: string
  email: string
}

const UNREACHABLE = 'Couldn’t reach the server. Check your connection and try again.'

// fetch sends cookies to our own address by default, so the session cookie goes
// along with every request without any extra setting.
async function requestUser(path: string, init?: RequestInit): Promise<User | null> {
  let response: Response
  let body: { user?: User | null; error?: string }
  try {
    response = await fetch(path, init)
    body = await response.json()
  } catch (cause) {
    // No connection, or an answer that isn't JSON (such as a hosting error page).
    throw new Error(UNREACHABLE, { cause })
  }
  // fetch only fails when there's no answer at all, so error statuses need their own check.
  if (!response.ok || body.user === undefined) throw new Error(body.error ?? UNREACHABLE)
  return body.user
}

function postJson(path: string, data: object) {
  return requestUser(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

// The server answers sign-up and log-in with the account, so these never return null.
export async function signUp(details: { displayName: string; email: string; password: string }) {
  return (await postJson('/api/auth/signup', details))!
}

export async function logIn(details: { email: string; password: string }) {
  return (await postJson('/api/auth/login', details))!
}

// The logged-in account, or null.
export function fetchCurrentUser() {
  return requestUser('/api/auth/me')
}

// Log-out answers 204 with no body, so it can't use requestUser.
export async function logOut(): Promise<void> {
  let response: Response
  try {
    response = await fetch('/api/auth/logout', { method: 'POST' })
  } catch (cause) {
    throw new Error(UNREACHABLE, { cause })
  }
  if (!response.ok) throw new Error('Couldn’t log you out. Try again.')
}
