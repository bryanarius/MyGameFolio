import { useState } from 'react'
import type { Game } from '../types/collection'
import { CoverLink, TitleLink } from './GameLinks'
import './SearchResult.css'

interface SearchResultProps {
  game: Game
  inCollection: boolean
  onAdd: (game: Game) => Promise<void>
}

export function SearchResult({ game, inCollection, onAdd }: SearchResultProps) {
  // While the server saves the game, so the button can say so and ignore extra clicks.
  const [adding, setAdding] = useState(false)
  const details = [game.releaseYear ?? 'TBA', game.platforms.join(', ')].filter(Boolean).join(' · ')
  const unavailable = inCollection || adding

  async function handleClick() {
    if (unavailable) return
    setAdding(true)
    try {
      await onAdd(game)
    } finally {
      // On success the game is now in the collection, so the button shows that instead.
      setAdding(false)
    }
  }

  return (
    <li className="search-result game-card">
      <CoverLink game={game} />
      <div className="search-result-details">
        <h2>
          <TitleLink game={game} />
        </h2>
        <p>{details}</p>
        {game.genres.length > 0 && <p>{game.genres.join(', ')}</p>}
      </div>
      {/* aria-disabled instead of disabled: a disabled button would lose keyboard
          focus the moment it's pressed. */}
      <button
        type="button"
        className="add-button"
        aria-disabled={unavailable}
        aria-label={inCollection ? `In collection: ${game.title}` : `Add ${game.title} to collection`}
        onClick={handleClick}
      >
        {inCollection ? '✓ In collection' : adding ? 'Adding…' : '+ Add'}
      </button>
    </li>
  )
}
