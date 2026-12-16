import type { CollectionEntry } from '../types/collection'
import { STATUS_LABELS } from '../lib/playStatus'

interface CollectionCardProps {
  entry: CollectionEntry
}

export function CollectionCard({ entry }: CollectionCardProps) {
  const { game, status, rating } = entry

  return (
    <article className="collection-card">
      <span className={`status-badge status-${status}`}>{STATUS_LABELS[status]}</span>
      <h3>{game.title}</h3>
      <p className="card-meta">
        {game.releaseYear ?? 'TBA'} · {game.platforms.join(', ')}
      </p>
      <p className="card-genres">{game.genres.join(', ')}</p>
      <p className="card-rating">{rating === null ? 'Not rated' : `${rating}/10`}</p>
    </article>
  )
}
