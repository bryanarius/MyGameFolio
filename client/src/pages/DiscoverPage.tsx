import { useState } from 'react'
import { SearchResult } from '../components/SearchResult'
import { useGameSearch, type SearchState } from '../hooks/useGameSearch'
import { usePageTitle } from '../hooks/usePageTitle'
import type { CollectionEntry, Game } from '../types/collection'

function statusText(state: SearchState): string {
  switch (state.status) {
    case 'idle':
      return 'Results update as you type.'
    case 'loading':
      return state.isSlow ? 'Still searching. The server may be waking up, which can take a minute.' : 'Searching…'
    case 'error':
      return ''
    case 'success':
      if (state.games.length === 0) return 'No games found. Try a different title.'
      return `${state.games.length} ${state.games.length === 1 ? 'game' : 'games'} found`
  }
}

interface DiscoverPageProps {
  collection: CollectionEntry[]
  onAddGame: (game: Game) => void
}

export function DiscoverPage({ collection, onAddGame }: DiscoverPageProps) {
  usePageTitle('Discover')
  const [text, setText] = useState('')
  const { state, retry } = useGameSearch(text)
  const savedIds = new Set(collection.map((entry) => entry.game.igdbId))

  return (
    <main className="page">
      <p className="breadcrumb">Explore the universe of games</p>
      <h1>Discover Games</h1>
      <p className="page-description">Find your next favorite game and add it to your collection.</p>

      <label className="search-field">
        Search by title
        <input
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="e.g. Hollow Knight"
          maxLength={100}
          autoComplete="off"
        />
      </label>

      <p className="search-status" role="status">
        {statusText(state)}
      </p>

      {state.status === 'error' && (
        <div className="empty-state" role="alert">
          <p>{state.message}</p>
          <button type="button" onClick={retry}>
            Try again
          </button>
        </div>
      )}

      {state.status === 'success' && state.games.length > 0 && (
        <ul className="search-results" aria-label="Search results">
          {state.games.map((game) => (
            <SearchResult
              key={game.igdbId}
              game={game}
              inCollection={savedIds.has(game.igdbId)}
              onAdd={onAddGame}
            />
          ))}
        </ul>
      )}

      <p className="sample-note">
        Game data from <a href="https://www.igdb.com">IGDB</a>. Games you add last until you refresh; saved
        collections arrive with accounts in M3.
      </p>
    </main>
  )
}
