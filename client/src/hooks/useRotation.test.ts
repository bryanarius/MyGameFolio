import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useRotation } from './useRotation'

// Fake timers: the test moves the clock itself, so seven seconds take no time.
beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  // Undo the "hidden tab" test, which gives document its own `hidden`.
  Reflect.deleteProperty(document, 'hidden')
})

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

describe('useRotation', () => {
  it('moves to the next item on time, and back to the first after the last', () => {
    const { result } = renderHook(() => useRotation(3, 1000))
    expect(result.current.index).toBe(0)

    wait(999)
    expect(result.current.index).toBe(0)
    wait(1)
    expect(result.current.index).toBe(1)
    wait(1000)
    expect(result.current.index).toBe(2)
    wait(1000)
    expect(result.current.index).toBe(0)
  })

  it('holds still while paused, and goes on when played again', () => {
    const { result } = renderHook(() => useRotation(3, 1000))

    act(() => result.current.toggle())
    expect(result.current.playing).toBe(false)
    wait(5000)
    expect(result.current.index).toBe(0)

    act(() => result.current.toggle())
    wait(1000)
    expect(result.current.index).toBe(1)
  })

  it('doesn’t move with only one item', () => {
    const { result } = renderHook(() => useRotation(1, 1000))

    wait(5000)
    expect(result.current.index).toBe(0)
  })

  it('never moves for visitors who ask for reduced motion', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    const { result } = renderHook(() => useRotation(3, 1000))

    expect(result.current.canPlay).toBe(false)
    wait(5000)
    expect(result.current.index).toBe(0)
  })

  it('holds still while the tab is hidden', () => {
    const { result } = renderHook(() => useRotation(3, 1000))

    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
    act(() => document.dispatchEvent(new Event('visibilitychange')))
    wait(5000)
    expect(result.current.index).toBe(0)
  })
})
