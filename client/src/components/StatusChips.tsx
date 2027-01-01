import { PLAY_STATUSES, type PlayStatus } from '../types/collection'
import { STATUS_LABELS } from '../lib/playStatus'
import './StatusChips.css'

interface StatusChipsProps {
  selected: PlayStatus | null
  total: number
  counts: Record<PlayStatus, number>
  onSelect: (status: PlayStatus | null) => void
}

// One chip per status with its count, plus All: they replace both the stat
// tiles (the counts) and the tabs (the filter) that used to repeat each other.
//
// Toggle buttons rather than ARIA tabs: they filter one list instead of
// switching between separate panels. aria-pressed tells screen readers which
// one is on.
export function StatusChips({ selected, total, counts, onSelect }: StatusChipsProps) {
  const chips: { value: PlayStatus | null; label: string; count: number }[] = [
    { value: null, label: 'All', count: total },
    ...PLAY_STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status], count: counts[status] })),
  ]

  return (
    <div className="status-chips" role="group" aria-label="Filter by status">
      {chips.map((chip) => (
        <button
          key={chip.label}
          type="button"
          className="status-chip"
          aria-pressed={selected === chip.value}
          onClick={() => onSelect(chip.value)}
        >
          {/* The status's colour, the same as the strip on its covers. All is white. */}
          <span
            className="status-chip-dot"
            aria-hidden="true"
            style={{ background: chip.value ? `var(--status-${chip.value})` : 'var(--text-strong)' }}
          />
          {chip.label} <span className="status-chip-count">{chip.count}</span>
        </button>
      ))}
    </div>
  )
}
