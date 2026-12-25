import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { LoadingMessage, SLOW_AFTER_MS } from './LoadingMessage'

// Fake timers let the test move the clock forward instead of really waiting.
beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('LoadingMessage', () => {
  it('starts with the usual loading message', () => {
    render(<LoadingMessage />)

    expect(screen.getByRole('status')).toHaveTextContent('Loading your collection…')
  })

  it('explains a slow load as the server waking up', () => {
    render(<LoadingMessage />)

    // act: the timer updates state, so let React finish re-rendering before checking.
    act(() => vi.advanceTimersByTime(SLOW_AFTER_MS - 1))
    expect(screen.getByRole('status')).toHaveTextContent('Loading your collection…')

    act(() => vi.advanceTimersByTime(1))
    expect(screen.getByRole('status')).toHaveTextContent(/Waking up the server/)
  })
})
