import { useEffect, useState } from 'react'
import { fetchGame } from '../api/games'
import type { GameInfo } from '../types/collection'

// Always exactly one of these. "notFound" is its own state, not an error:
// trying again won't make a game exist.
export type GameInfoState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error'; message: string }
  | { status: 'success'; game: GameInfo }

// Loads one game, again when the id changes (another game's page) or on retry.
export function useGameInfo(igdbId: number): { state: GameInfoState; retry: () => void } {
  const [attempt, setAttempt] = useState(0)
  // Says which game and attempt an answer belongs to. Moving to another game's
  // page changes it, so the old game is never shown under the new URL.
  const key = `${igdbId}:${attempt}`
  const [finished, setFinished] = useState<{ key: string; state: GameInfoState } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchGame(igdbId, controller.signal)
      .then((game) => {
        if (controller.signal.aborted) return
        setFinished({ key, state: game ? { status: 'success', game } : { status: 'notFound' } })
      })
      .catch((error: unknown) => {
        // Cancelling makes fetch fail too, but that isn't a problem to show.
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : 'Something went wrong.'
        setFinished({ key, state: { status: 'error', message } })
      })
    return () => controller.abort()
  }, [igdbId, key])

  // Derived, not stored: until the current key has an answer, it's loading.
  const state: GameInfoState = finished?.key === key ? finished.state : { status: 'loading' }
  return { state, retry: () => setAttempt((count) => count + 1) }
}
