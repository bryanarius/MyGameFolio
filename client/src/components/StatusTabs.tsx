import { PLAY_STATUSES, type PlayStatus } from '../types/collection'
import { STATUS_LABELS } from '../lib/playStatus'
import './StatusTabs.css'

interface StatusTabsProps {
  selected: PlayStatus | null
  total: number
  counts: Record<PlayStatus, number>
  onSelect: (status: PlayStatus | null) => void
}

// Toggle buttons rather than ARIA tabs: they filter one list instead of
// switching between separate panels. aria-pressed tells screen readers
// which one is active.
export function StatusTabs({ selected, total, counts, onSelect }: StatusTabsProps) {
  const tabs: { value: PlayStatus | null; label: string; count: number }[] = [
    { value: null, label: 'All Games', count: total },
    ...PLAY_STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status], count: counts[status] })),
  ]

  return (
    <div className="status-tabs" role="group" aria-label="Filter by status">
      {tabs.map((tab) => (
        <button
          key={tab.label}
          type="button"
          className="status-tab"
          aria-pressed={selected === tab.value}
          onClick={() => onSelect(tab.value)}
        >
          {tab.label}{' '}
          <span className="tab-count">{tab.count}</span>
        </button>
      ))}
    </div>
  )
}
