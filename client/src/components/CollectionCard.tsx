import { useId, useState } from 'react'
import type { CollectionEntry } from '../types/collection'
import { STATUS_LABELS } from '../lib/playStatus'
import type { EntryEdits } from '../lib/updateCollection'
import { CoverArt } from './CoverArt'
import { EditGameModal } from './EditGameModal'
import { TitleLink } from './GameLinks'
import './CollectionCard.css'

interface CollectionCardProps {
  entry: CollectionEntry
  onEdit: (id: string, edits: EntryEdits) => void
  onRemove: (id: string) => void
}

// One cover on the collection's cover wall: the art with the rating on it, a
// strip in the status's colour, then the title and status. No dropdowns: the
// cover opens the Edit modal, where status, rating, notes and Remove live. The
// title still goes to the game's page.
export function CollectionCard({ entry, onEdit, onRemove }: CollectionCardProps) {
  const { game, status, rating } = entry
  // The modal is only on the page while it's open (see EditGameModal).
  const [editing, setEditing] = useState(false)
  // useId gives an id that's unique on the page, so the article can be named
  // by its heading: screen readers (and tests) can find "the Cozy Farm card".
  const titleId = useId()
  const statusColour = `var(--status-${status})`

  return (
    <article className="collection-card" aria-labelledby={titleId}>
      <button type="button" className="card-cover" onClick={() => setEditing(true)} aria-label={`Edit ${game.title}`}>
        <CoverArt game={game} />
        {/* The rating on the art, as in the design. Hidden from screen readers,
            who hear it in the status line below instead. */}
        {rating !== null && (
          <span className="card-rating" aria-hidden="true">
            {rating}
          </span>
        )}
        <span className="card-edit-hint" aria-hidden="true">
          Edit
        </span>
      </button>
      <span className="card-strip" style={{ background: statusColour }} aria-hidden="true" />

      <h3 id={titleId}>
        <TitleLink game={game} />
      </h3>
      <p className="card-status" style={{ color: statusColour }}>
        {STATUS_LABELS[status]}
        <span className="visually-hidden">{rating === null ? ', not rated' : `, rated ${rating} out of 10`}</span>
      </p>

      {editing && (
        <EditGameModal entry={entry} onSave={onEdit} onRemove={onRemove} onClose={() => setEditing(false)} />
      )}
    </article>
  )
}
