import { useEffect, useState } from 'react'
import { searchGames, type SearchPage } from '../api/games'

const DEBOUNCE_MS = 300
const MIN_LENGTH = 2
// After this long, the server is probably waking up, so the page explains the wait.
const SLOW_MS = 4000

// One value that's always in exactly one state, so impossible mixes like
// "loading and failed" can't happen.
export type SearchState =
  | { status: 'idle' }
  | { status: 'loading'; isSlow: boolean }
  | { status: 'error'; message: string }
  | ({ status: 'success' } & SearchPage)

// page starts at 1. The caller resets it to 1 when the text changes.
export function useGameSearch(text: string, page: number): { state: SearchState; retry: () => void } {
  const query = text.trim()
  const [attempt, setAttempt] = useState(0)
  const [finished, setFinished] = useState<{ key: string; state: SearchState } | null>(null)

  const [slowKey, setSlowKey] = useState<string | null>(null)

  const isSearchable = query.length >= MIN_LENGTH
  // Says which search a result belongs to. Retrying changes it, so the same text searches again.
  const key = `${attempt}:${page}:${query}`

  useEffect(() => {
    if (!isSearchable) return
    const controller = new AbortController()

    async function search() {
      try {
        const results = await searchGames(query, page, controller.signal)
        if (!controller.signal.aborted) setFinished({ key, state: { status: 'success', ...results } })
      } catch (error) {
        // Cancelling makes fetch fail too, but that isn't a problem to show.
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : 'Something went wrong.'
        setFinished({ key, state: { status: 'error', message } })
      }
    }

    // Wait for a pause in typing, so "zelda" is one request instead of four.
    const timer = setTimeout(search, DEBOUNCE_MS)
    const slowTimer = setTimeout(() => setSlowKey(key), SLOW_MS)

    // Runs before the next search and when leaving the page: drop the waiting
    // search and cancel the running one, so an old answer can't replace a newer one.
    return () => {
      clearTimeout(timer)
      clearTimeout(slowTimer)
      controller.abort()
    }
  }, [isSearchable, query, page, key])

  // Derived, not stored: until the current search has finished, it's loading.
  let state: SearchState = { status: 'loading', isSlow: slowKey === key }
  if (!isSearchable) state = { status: 'idle' }
  else if (finished?.key === key) state = finished.state

  return { state, retry: () => setAttempt((n) => n + 1) }
}
