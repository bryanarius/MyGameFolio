import type { Game } from '../types/collection'
import { CoverArt } from './CoverArt'

interface SearchResultProps {
  game: Game
  inCollection: boolean
  onAdd: (game: Game) => void
}

export function SearchResult({ game, inCollection, onAdd }: SearchResultProps) {
  const details = [game.releaseYear ?? 'TBA', game.platforms.join(', ')].filter(Boolean).join(' · ')

  return (
    <li className="search-result">
      <CoverArt game={game} />
      <div className="search-result-details">
        <h2>{game.title}</h2>
        <p>{details}</p>
        {game.genres.length > 0 && <p>{game.genres.join(', ')}</p>}
      </div>
      {/* aria-disabled instead of disabled: a disabled button would lose keyboard
          focus the moment it's pressed. */}
      <button
        type="button"
        className="add-button"
        aria-disabled={inCollection}
        aria-label={inCollection ? `In collection: ${game.title}` : `Add ${game.title} to collection`}
        onClick={() => {
          if (!inCollection) onAdd(game)
        }}
      >
        {inCollection ? '✓ In collection' : '+ Add'}
      </button>
    </li>
  )
}
