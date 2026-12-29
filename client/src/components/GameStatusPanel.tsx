import { useState } from 'react'
import { isPlayStatus, STATUS_LABELS } from '../lib/playStatus'
import { MAX_RATING, MIN_RATING } from '../lib/updateCollection'
import { PLAY_STATUSES, type CollectionEntry, type Game, type PlayStatus } from '../types/collection'
import './GameStatusPanel.css'

const RATING_OPTIONS = Array.from({ length: MAX_RATING - MIN_RATING + 1 }, (_, i) => MIN_RATING + i)

interface GameStatusPanelProps {
  game: Game
  /** The visitor's entry for this game, or undefined if it isn't in their collection. */
  entry: CollectionEntry | undefined
  onAdd: (game: Game) => Promise<void>
  onStatusChange: (id: string, status: PlayStatus) => void
  onRatingChange: (id: string, rating: number | null) => void
}

// The game details page's "Your game" box: Add to Collection, or, once the game
// is in the collection, its status and rating. Changes go through the same
// functions as the collection cards, so both pages always agree.
export function GameStatusPanel({ game, entry, onAdd, onStatusChange, onRatingChange }: GameStatusPanelProps) {
  // While the server saves the game, so the button can say so and ignore extra clicks.
  const [adding, setAdding] = useState(false)

  async function handleAdd() {
    if (adding) return
    setAdding(true)
    try {
      await onAdd(game)
    } finally {
      setAdding(false)
    }
  }

  return (
    <section className="game-status" aria-labelledby="game-status-title">
      <h2 id="game-status-title">Your game</h2>

      {entry ? (
        <>
          <p>Keep your gaming journey up to date.</p>
          {/* Real radio buttons in a fieldset: the browser gives them arrow-key
              movement, and the legend names the group for screen readers (the
              panel's heading already says it visually). */}
          <fieldset className="game-status-options">
            <legend className="visually-hidden">Status</legend>
            {PLAY_STATUSES.map((status) => (
              <label key={status}>
                <input
                  type="radio"
                  name="game-status"
                  value={status}
                  checked={entry.status === status}
                  onChange={(event) => {
                    if (isPlayStatus(event.target.value)) onStatusChange(entry.id, event.target.value)
                  }}
                />
                {STATUS_LABELS[status]}
              </label>
            ))}
          </fieldset>

          <label className="game-status-rating">
            Your rating
            <select
              value={entry.rating ?? ''}
              onChange={(event) => {
                const value = event.target.value
                onRatingChange(entry.id, value === '' ? null : Number(value))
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
        </>
      ) : (
        <>
          <p>Not in your collection yet. Games you add start in your Backlog.</p>
          {/* aria-disabled instead of disabled: a disabled button would lose
              keyboard focus the moment it's pressed. */}
          <button type="button" className="game-status-add" aria-disabled={adding} onClick={handleAdd}>
            {adding ? 'Adding…' : '+ Add to Collection'}
          </button>
        </>
      )}
    </section>
  )
}
