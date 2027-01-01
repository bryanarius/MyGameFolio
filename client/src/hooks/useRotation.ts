import { useEffect, useState, useSyncExternalStore } from 'react'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

// Both of these read something the browser owns, not React. useSyncExternalStore
// is React's hook for that: subscribe says how to hear about changes, and the
// second function reads the current value. React re-renders when it changes.
function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribeToReducedMotion, () => window.matchMedia(REDUCED_MOTION).matches)
}

function subscribeToVisibility(onChange: () => void) {
  document.addEventListener('visibilitychange', onChange)
  return () => document.removeEventListener('visibilitychange', onChange)
}

// True while the tab is in the background or minimized.
function usePageHidden(): boolean {
  return useSyncExternalStore(subscribeToVisibility, () => document.hidden)
}

export interface Rotation {
  /** Which item is showing, from 0 to count - 1. */
  index: number
  /** False once the visitor presses pause. */
  playing: boolean
  /** False when the visitor's system asks for less motion: then it never moves, so there's nothing to pause. */
  canPlay: boolean
  toggle: () => void
}

// Moves through `count` items, one every `intervalMs`, back to the first after
// the last. It holds still while paused, while the tab is hidden (nobody is
// watching), and for visitors who've asked their system for reduced motion.
export function useRotation(count: number, intervalMs: number): Rotation {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const reducedMotion = usePrefersReducedMotion()
  const hidden = usePageHidden()
  const running = count > 1 && playing && !reducedMotion && !hidden

  // A timeout per item, not one interval: each item gets its full time, even
  // after a pause. The effect re-runs when index changes, starting the next one.
  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => setIndex((current) => (current + 1) % count), intervalMs)
    return () => clearTimeout(timer)
  }, [running, index, count, intervalMs])

  return {
    // count can shrink (or start at 0), so never point past the end.
    index: count > 0 ? index % count : 0,
    playing,
    canPlay: !reducedMotion,
    toggle: () => setPlaying((current) => !current),
  }
}
