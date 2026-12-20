import type { Game } from '../types/collection'

const UNREACHABLE = 'Couldn’t reach game search. Check your connection and try again.'

// Asks our own server, which talks to IGDB. Passing a signal lets the caller cancel.
export async function searchGames(query: string, signal: AbortSignal): Promise<Game[]> {
  let response: Response
  let body: { games?: Game[]; error?: string }
  try {
    response = await fetch(`/api/games/search?${new URLSearchParams({ q: query })}`, { signal })
    body = await response.json()
  } catch (cause) {
    // No connection, or an answer that isn't JSON (such as a hosting error page).
    throw new Error(UNREACHABLE, { cause })
  }
  // fetch only fails when there's no answer at all, so error statuses need their own check.
  if (!response.ok || !body.games) throw new Error(body.error ?? UNREACHABLE)
  return body.games
}
