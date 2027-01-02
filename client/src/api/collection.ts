import type { CollectionEntry, PlayStatus } from '../types/collection'

const UNREACHABLE = 'Couldn’t reach the server. Check your connection and try again.'

// Sends a request and returns the JSON answer, turning every kind of failure
// into an Error with a message that's fine to show.
async function send<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  let body: T & { error?: string }
  try {
    response = await fetch(path, init)
    body = await response.json()
  } catch (cause) {
    // Cancelling throws an AbortError: pass it on unchanged, so the caller can tell
    // "I cancelled this" apart from a real failure.
    if (cause instanceof DOMException && cause.name === 'AbortError') throw cause
    throw new Error(UNREACHABLE, { cause })
  }
  if (!response.ok) throw new Error(body.error ?? UNREACHABLE)
  return body
}

const jsonRequest = (method: string, data: object): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
})

// The logged-in user's collection. The server knows whose from the session cookie.
export async function fetchCollection(signal?: AbortSignal): Promise<CollectionEntry[]> {
  return (await send<{ entries: CollectionEntry[] }>('/api/collection', { signal })).entries
}

// Only the IGDB id is sent: the server looks the game up itself.
export async function addToCollection(igdbId: number): Promise<CollectionEntry> {
  return (await send<{ entry: CollectionEntry }>('/api/collection', jsonRequest('POST', { igdbId }))).entry
}

export async function updateEntry(
  id: string,
  changes: { status?: PlayStatus; rating?: number | null; notes?: string | null; platform?: string | null },
): Promise<CollectionEntry> {
  return (await send<{ entry: CollectionEntry }>(`/api/collection/${id}`, jsonRequest('PATCH', changes))).entry
}

// Removing answers 204 with no body, so it can't use send(), which reads JSON.
export async function removeFromCollection(id: string): Promise<void> {
  let response: Response
  try {
    response = await fetch(`/api/collection/${id}`, { method: 'DELETE' })
  } catch (cause) {
    throw new Error(UNREACHABLE, { cause })
  }
  if (response.ok) return
  // An error answer does have a JSON body with the message.
  const body: { error?: string } = await response.json().catch(() => ({}))
  throw new Error(body.error ?? 'Couldn’t remove that game. Try again.')
}
