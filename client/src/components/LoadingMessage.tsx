import { useEffect, useState } from 'react'

// Most loads finish well before this. One that takes longer is almost always
// the free server waking up after sitting idle.
export const SLOW_AFTER_MS = 4000

// "Loading your collection…" (or whatever label it's given), then, if that takes
// a while, an explanation, so a visitor knows the wait is normal and how long it
// may last.
export function LoadingMessage({ label = 'Loading your collection…' }: { label?: string }) {
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS)
    // Loading finished first (this component went away): cancel the timer, so it
    // never updates a component that's no longer on screen.
    return () => clearTimeout(timer)
  }, [])

  // role="status" makes screen readers announce the text when it changes.
  return (
    <p className="loading-message" role="status">
      {slow
        ? 'Waking up the server. This can take up to a minute after it’s been idle.'
        : label}
    </p>
  )
}
