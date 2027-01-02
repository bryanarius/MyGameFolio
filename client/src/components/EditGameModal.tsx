import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { STATUS_LABELS } from '../lib/playStatus'
import { defaultPlayedOn, MAX_NOTES_LENGTH, MAX_RATING, MIN_RATING, type EntryEdits } from '../lib/updateCollection'
import { PLAY_STATUSES, type CollectionEntry, type PlayStatus } from '../types/collection'
import { CoverArt } from './CoverArt'
import './EditGameModal.css'

const RATINGS = Array.from({ length: MAX_RATING - MIN_RATING + 1 }, (_, i) => MIN_RATING + i)

interface EditGameModalProps {
  entry: CollectionEntry
  /** The whole collection, to pick a default platform from. */
  collection: CollectionEntry[]
  onSave: (id: string, edits: EntryEdits) => void
  /** Called once the dialog has closed, whether saved, cancelled, or Escaped. */
  onClose: () => void
  /** Offers "Remove from collection" when given. The game page leaves it out. */
  onRemove?: (id: string) => void
}

// Edits a collection entry's status, rating, and notes, and saves them together.
//
// The card renders this only while it's open. That means every opening starts
// fresh: the draft below is set from the entry when the modal appears, so
// cancelled changes never linger until the next time.
export function EditGameModal({ entry, collection, onSave, onClose, onRemove }: EditGameModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  // A draft: nothing changes in the collection until Save.
  const [status, setStatus] = useState<PlayStatus>(entry.status)
  const [rating, setRating] = useState<number | null>(entry.rating)
  const [notes, setNotes] = useState(entry.notes ?? '')
  // With none chosen yet, your usual platform starts ticked. It's only a
  // suggestion: nothing is saved until Save. The function form runs once, when
  // the modal opens, instead of on every render.
  const [playedOn, setPlayedOn] = useState<string[]>(() =>
    entry.playedOn.length > 0 ? entry.playedOn : defaultPlayedOn(collection, entry.game),
  )
  // Removing takes two clicks, because it also deletes the rating, status and
  // notes, and there's no undo.
  const [confirmingRemove, setConfirmingRemove] = useState(false)
  const removeButtonRef = useRef<HTMLButtonElement>(null)
  const keepButtonRef = useRef<HTMLButtonElement>(null)
  const wasConfirming = useRef(false)
  const { game } = entry

  // The button that was pressed disappears each time the footer switches, so
  // move keyboard focus on purpose instead of letting it fall to <body>: to
  // "Keep it" when asking (so Enter by accident doesn't delete), and back to
  // Remove after "Keep it". An effect runs after React has updated the page,
  // so the button to focus is there by then.
  useEffect(() => {
    if (confirmingRemove) keepButtonRef.current?.focus()
    else if (wasConfirming.current) removeButtonRef.current?.focus()
    wasConfirming.current = confirmingRemove
  }, [confirmingRemove])

  // Open as soon as it appears. showModal() keeps the rest of the page out of
  // reach, closes on Escape, and returns focus to the button that opened it.
  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  function handleSubmit(event: FormEvent) {
    // A form would normally reload the page; this one only saves and closes.
    event.preventDefault()
    // Close first: closing puts focus back on the Edit button. Saving second
    // lets the page move focus elsewhere if the save takes the card out of view.
    dialogRef.current?.close()
    onSave(entry.id, { status, rating, notes, playedOn })
  }

  const close = () => dialogRef.current?.close()

  // A new array each time, never a changed one, so React sees the update.
  function togglePlatform(name: string) {
    setPlayedOn((current) => (current.includes(name) ? current.filter((n) => n !== name) : [...current, name]))
  }

  // Close first, as with Save: focus goes back to the card's cover, then the
  // page moves it on when the card disappears.
  function handleRemove() {
    close()
    onRemove?.(entry.id)
  }

  return (
    // onClose runs however it closes (Save, Cancel, ×, Escape), so the card
    // always hears about it and stops rendering the modal.
    <dialog ref={dialogRef} className="edit-game" aria-labelledby="edit-game-title" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <header className="edit-game-header">
          {/* The grab handle of the bottom sheet it becomes on phones. */}
          <span className="edit-game-handle" aria-hidden="true" />
          <h2 id="edit-game-title">Edit game</h2>
          <button type="button" className="edit-game-x" onClick={close} aria-label="Close">
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <div className="edit-game-body">
          <div className="edit-game-summary">
            <CoverArt game={game} />
            <div>
              <h3>{game.title}</h3>
              <p>{[game.genres.join(', '), game.releaseYear].filter(Boolean).join(' · ')}</p>
            </div>
          </div>

          {/* Radio buttons in fieldsets: arrow keys move between the choices,
              and the legend names each group for screen readers. */}
          <fieldset className="edit-game-choices">
            <legend>Collection status</legend>
            <div className="edit-game-statuses">
              {PLAY_STATUSES.map((value) => (
                // Each chip knows its status colour: the CSS uses it for the
                // dot, and for the border and tint once it's chosen.
                <label key={value} style={{ '--chip-colour': `var(--status-${value})` } as CSSProperties}>
                  <input
                    type="radio"
                    name="status"
                    value={value}
                    checked={status === value}
                    onChange={() => setStatus(value)}
                  />
                  <span className="edit-game-dot" aria-hidden="true" />
                  {STATUS_LABELS[value]}
                </label>
              ))}
            </div>
          </fieldset>

          {/* The game's own platforms from IGDB; hidden when it lists none.
              Checkboxes, not radios: you can play a game on several. Leaving
              them all unticked means none chosen. */}
          {game.platforms.length > 0 && (
            <fieldset className="edit-game-choices">
              <legend>
                Played on <span className="edit-game-optional">Choose any</span>
              </legend>
              <div className="edit-game-platforms">
                {game.platforms.map((name) => (
                  <label key={name}>
                    <input type="checkbox" checked={playedOn.includes(name)} onChange={() => togglePlatform(name)} />
                    {name}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset className="edit-game-choices">
            <legend>
              Your rating <span className="edit-game-optional">Optional</span>
            </legend>
            <div className="edit-game-ratings">
              <label>
                <input type="radio" name="rating" checked={rating === null} onChange={() => setRating(null)} />
                None
              </label>
              {RATINGS.map((value) => (
                <label key={value}>
                  <input type="radio" name="rating" checked={rating === value} onChange={() => setRating(value)} />
                  {value}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="edit-game-notes">
            <label htmlFor="edit-game-notes">
              Personal notes <span className="edit-game-optional">Optional</span>
            </label>
            <textarea
              id="edit-game-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              maxLength={MAX_NOTES_LENGTH}
              rows={4}
              placeholder="What stood out? Where did you leave off?"
              aria-describedby="edit-game-notes-count"
            />
            <p id="edit-game-notes-count" className="edit-game-count">
              {notes.length} / {MAX_NOTES_LENGTH} characters
            </p>
          </div>
        </div>

        <footer className="edit-game-footer">
          {confirmingRemove ? (
            <>
              <p className="edit-game-confirm">Remove {game.title} from your collection?</p>
              <button
                type="button"
                ref={keepButtonRef}
                className="button-secondary"
                onClick={() => setConfirmingRemove(false)}
              >
                Keep it
              </button>
              <button type="button" className="button-primary" onClick={handleRemove}>
                Yes, remove
              </button>
            </>
          ) : (
            <>
              {onRemove && (
                <button
                  type="button"
                  ref={removeButtonRef}
                  className="edit-game-remove"
                  onClick={() => setConfirmingRemove(true)}
                >
                  Remove from collection
                </button>
              )}
              <button type="button" className="button-secondary" onClick={close}>
                Cancel
              </button>
              <button type="submit" className="button-primary">
                Save changes
              </button>
            </>
          )}
        </footer>
      </form>
    </dialog>
  )
}
