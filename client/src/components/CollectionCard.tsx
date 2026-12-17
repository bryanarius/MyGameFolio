import { PLAY_STATUSES, type CollectionEntry, type PlayStatus } from '../types/collection'
import { isPlayStatus, STATUS_LABELS } from '../lib/playStatus'
import { MAX_RATING, MIN_RATING } from '../lib/updateCollection'
import { CoverArt } from './CoverArt'

const RATING_OPTIONS = Array.from({ length: MAX_RATING - MIN_RATING + 1 }, (_, i) => MIN_RATING + i)

interface CollectionCardProps {
  entry: CollectionEntry
  onRatingChange: (id: string, rating: number | null) => void
  onStatusChange: (id: string, status: PlayStatus) => void
}

export function CollectionCard({ entry, onRatingChange, onStatusChange }: CollectionCardProps) {
  const { id, game, status, rating } = entry
  // Drops the genres when there are none, so the "·" separator never stands alone.
  const meta = [game.genres.join(', '), game.releaseYear ?? 'TBA'].filter(Boolean).join(' · ')

  return (
    <article className="collection-card">
      <div className="cover-wrap">
        <CoverArt game={game} />
        <span className={`status-badge status-${status}`}>{STATUS_LABELS[status]}</span>
      </div>

      <div className="card-body">
        <h3>{game.title}</h3>
        <p className="card-meta">{meta}</p>
        {game.platforms.length > 0 && <p className="card-platforms">{game.platforms.join(' · ')}</p>}

        <div className="card-controls">
          <label>
            Rating
            <select
              aria-label={`Rating for ${game.title}`}
              value={rating ?? ''}
              onChange={(event) => {
                const value = event.target.value
                onRatingChange(id, value === '' ? null : Number(value))
              }}
            >
              <option value="">Not rated</option>
              {RATING_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}/10
                </option>
              ))}
            </select>
          </label>

          <label>
            Status
            <select
              aria-label={`Status for ${game.title}`}
              value={status}
              onChange={(event) => {
                const value = event.target.value
                if (isPlayStatus(value)) onStatusChange(id, value)
              }}
            >
              {PLAY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </article>
  )
}
