import { STATUS_LABELS } from '../lib/playStatus'
import { PLAY_STATUSES, type PlayStatus } from '../types/collection'
import './StatusBar.css'

interface StatusBarProps {
  counts: Record<PlayStatus, number>
}

// One bar split into the five statuses, each part as wide as its share of the
// collection, in the status colours, with a legend under it. The bar is for
// the eye only; the legend says the same in text, so screen readers get it
// from there. Statuses with no games are left out of both.
export function StatusBar({ counts }: StatusBarProps) {
  const shown = PLAY_STATUSES.filter((status) => counts[status] > 0)

  return (
    <div className="status-bar">
      <div className="status-bar-track" aria-hidden="true">
        {shown.map((status) => (
          <span
            key={status}
            className="status-bar-part"
            // flex-grow shares the width out by count: 2 games get twice the room of 1.
            style={{ flexGrow: counts[status], background: `var(--status-${status})` }}
          />
        ))}
      </div>
      <ul className="status-bar-legend" aria-label="Games by status">
        {shown.map((status) => (
          <li key={status}>
            <span className="status-bar-dot" style={{ background: `var(--status-${status})` }} aria-hidden="true" />
            {STATUS_LABELS[status]} <span className="status-bar-count">{counts[status]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
