import { useEffect, useState } from 'react'
import { fetchTrending } from '../api/games'
import type { Game } from '../types/collection'

type LoadGames = (signal: AbortSignal) => Promise<Game[]>

// Always exactly one of these, so "loading and failed" can't happen at once.
export type TrendingState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; games: Game[] }

// Loads the trending games once, and again whenever retry is called. load is
// the request to make: the landing page's 8 by default, or fetchTrendingPage
// for 20. Pass a function defined outside the component, so it's the same one
// on every render and doesn't make the effect run again.
export function useTrending(load: LoadGames = fetchTrending): { state: TrendingState; retry: () => void } {
  // Counts the attempts. Changing it makes the effect run again.
  const [attempt, setAttempt] = useState(0)
  // The latest answer, and which attempt it answered.
  const [finished, setFinished] = useState<{ attempt: number; state: TrendingState } | null>(null)

  useEffect(() => {
    // Cancels the request if the visitor leaves the page before it answers.
    const controller = new AbortController()
    load(controller.signal)
      .then((games) => {
        if (!controller.signal.aborted) setFinished({ attempt, state: { status: 'success', games } })
      })
      .catch((error: unknown) => {
        // Cancelling makes fetch fail too, but that isn't a problem to show.
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : 'Something went wrong.'
        setFinished({ attempt, state: { status: 'error', message } })
      })
    return () => controller.abort()
  }, [attempt, load])

  // Derived, not stored: until the current attempt has an answer, it's loading.
  // That way retrying shows the loading state again without an extra setState.
  const state: TrendingState = finished?.attempt === attempt ? finished.state : { status: 'loading' }
  return { state, retry: () => setAttempt((count) => count + 1) }
}
