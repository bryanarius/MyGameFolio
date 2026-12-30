import { useEffect, useRef, useState } from 'react'
import { PLAY_STATUSES, type CollectionEntry, type PlayStatus } from '../types/collection'
import { isPlayStatus, STATUS_LABELS } from '../lib/playStatus'
import { MAX_RATING, MIN_RATING, type EntryEdits } from '../lib/updateCollection'
import { EditGameModal } from './EditGameModal'
import { CoverLink, TitleLink } from './GameLinks'
import './CollectionCard.css'

const RATING_OPTIONS = Array.from({ length: MAX_RATING - MIN_RATING + 1 }, (_, i) => MIN_RATING + i)

interface CollectionCardProps {
  entry: CollectionEntry
  onRatingChange: (id: string, rating: number | null) => void
  onStatusChange: (id: string, status: PlayStatus) => void
  onEdit: (id: string, edits: EntryEdits) => void
  onRemove: (id: string) => void
}

export function CollectionCard({ entry, onRatingChange, onStatusChange, onEdit, onRemove }: CollectionCardProps) {
  const { id, game, status, rating, notes } = entry
  // The modal is only on the page while it's open (see EditGameModal).
  const [editing, setEditing] = useState(false)
  // Removing takes two clicks, because it also deletes the rating and status
  // and there's no undo.
  const [confirming, setConfirming] = useState(false)
  const removeButtonRef = useRef<HTMLButtonElement>(null)
  const wasConfirming = useRef(false)

  // After Cancel, the Remove button comes back: put keyboard focus on it, instead
  // of letting it fall to the top of the page. Focus lives outside React's
  // rendering, so changing it is a side effect, which is what useEffect is for.
  useEffect(() => {
    if (wasConfirming.current && !confirming) removeButtonRef.current?.focus()
    wasConfirming.current = confirming
  }, [confirming])
  // Drops the genres when there are none, so the "·" separator never stands alone.
  const meta = [game.genres.join(', '), game.releaseYear ?? 'TBA'].filter(Boolean).join(' · ')

  return (
    <article className="collection-card game-card">
      <CoverLink game={game}>
        <span className={`status-badge status-${status}`}>{STATUS_LABELS[status]}</span>
      </CoverLink>

      <div className="card-body">
        <h3>
          <TitleLink game={game} />
        </h3>
        <p className="card-meta">{meta}</p>
        {game.platforms.length > 0 && <p className="card-platforms">{game.platforms.join(' · ')}</p>}
        {notes && <p className="card-notes">{notes}</p>}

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

        <div className="card-remove">
          {confirming ? (
            <>
              <span>Remove from your collection?</span>
              <button type="button" className="remove-confirm" onClick={() => onRemove(id)}>
                Yes, remove
              </button>
              {/* Focus starts on Cancel, so pressing Enter by accident doesn't delete. */}
              <button type="button" onClick={() => setConfirming(false)} autoFocus>
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="card-edit"
                onClick={() => setEditing(true)}
                aria-label={`Edit ${game.title}`}
              >
                Edit
              </button>
              <button
                type="button"
                ref={removeButtonRef}
                onClick={() => setConfirming(true)}
                aria-label={`Remove ${game.title}`}
              >
                Remove
              </button>
            </>
          )}
        </div>
      </div>

      {editing && <EditGameModal entry={entry} onSave={onEdit} onClose={() => setEditing(false)} />}
    </article>
  )
}
