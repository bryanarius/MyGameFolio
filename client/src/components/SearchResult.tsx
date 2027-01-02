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
  // "Platform, Adventure, 2017": the first two genres and the year. Platforms
  // are on the game's details page; a list of eleven didn't fit on a card.
  const details = [...game.genres.slice(0, 2), game.releaseYear ?? 'TBA'].join(', ')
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
      <h2>
        <TitleLink game={game} />
      </h2>
      <p className="search-result-meta">{details}</p>
      {/* aria-disabled instead of disabled: a disabled button would lose keyboard
          focus the moment it's pressed. */}
      <button
        type="button"
        className={inCollection ? 'add-button is-saved' : 'add-button'}
        aria-disabled={unavailable}
        aria-label={inCollection ? `In collection: ${game.title}` : `Add ${game.title} to collection`}
        onClick={handleClick}
      >
        {/* The icons are drawn in CSS (::before), so screen readers don't read
            "check mark" or "plus". */}
        {inCollection ? 'In collection' : adding ? 'Adding…' : 'Add'}
      </button>
    </li>
  )
}
