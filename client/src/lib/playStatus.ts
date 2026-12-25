import { PLAY_STATUSES, type PlayStatus } from '../types/collection'

export const STATUS_LABELS: Record<PlayStatus, string> = {
  playing: 'Playing',
  completed: 'Completed',
  backlog: 'Backlog',
  dropped: 'Dropped',
  retired: 'Retired',
}

// Type guard: narrows a plain string (like a <select> value) to PlayStatus
// after checking it at runtime, instead of trusting a type cast.
export function isPlayStatus(value: string): value is PlayStatus {
  return (PLAY_STATUSES as readonly string[]).includes(value)
}
