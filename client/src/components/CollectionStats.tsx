import { PLAY_STATUSES, type PlayStatus } from '../types/collection'
import { STATUS_LABELS } from '../lib/playStatus'

interface CollectionStatsProps {
  total: number
  counts: Record<PlayStatus, number>
}

export function CollectionStats({ total, counts }: CollectionStatsProps) {
  return (
    <dl className="stats">
      <div className="stat">
        <dt>Games saved</dt>
        <dd>{total}</dd>
      </div>
      {PLAY_STATUSES.map((status) => (
        <div className="stat" key={status}>
          <dt>{STATUS_LABELS[status]}</dt>
          <dd>{counts[status]}</dd>
        </div>
      ))}
    </dl>
  )
}
