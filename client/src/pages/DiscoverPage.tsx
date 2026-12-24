import { useRef, useState } from 'react'
import { SearchResult } from '../components/SearchResult'
import { useGameSearch, type SearchState } from '../hooks/useGameSearch'
import { usePageTitle } from '../hooks/usePageTitle'
import type { CollectionEntry, Game } from '../types/collection'
import './DiscoverPage.css'

// Matches PAGE_SIZE in server/src/games/router.ts.
const PAGE_SIZE = 20

function statusText(state: SearchState): string {
  switch (state.status) {
    case 'idle':
      return 'Results update as you type.'
    case 'loading':
      return state.isSlow ? 'Still searching. The server may be waking up, which can take a minute.' : 'Searching…'
    case 'error':
      return ''
    case 'success': {
      if (state.totalResults === 0) return 'No games found. Try a different title.'
      if (state.totalPages === 1) return `${state.totalResults} ${state.totalResults === 1 ? 'game' : 'games'} found`
      // The position of this page's first and last game among all the results.
      const first = (state.page - 1) * PAGE_SIZE + 1
      return `Showing ${first}–${first + state.games.length - 1} of ${state.totalResults} games`
    }
  }
}

interface DiscoverPageProps {
  collection: CollectionEntry[]
  isSample: boolean
  /** Resolves once the game is added (or adding failed and the app showed why). */
  onAddGame: (game: Game) => Promise<void>
}

export function DiscoverPage({ collection, isSample, onAddGame }: DiscoverPageProps) {
  usePageTitle('Discover')
  const [text, setText] = useState('')
  const [page, setPage] = useState(1)
  const { state, retry } = useGameSearch(text, page)
  const statusRef = useRef<HTMLParagraphElement>(null)

  // New text is a new search, so it starts again on page 1. Done here, in the
  // event handler, rather than in an effect that watches the text: one update,
  // and no render with the new text but the old page.
  function handleTextChange(value: string) {
    setText(value)
    setPage(1)
  }

  // The buttons are at the bottom of the list. Moving focus to the status line
  // at the top scrolls back up and lets screen readers hear the new range.
  function goToPage(next: number) {
    setPage(next)
    statusRef.current?.focus()
  }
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
          onChange={(event) => handleTextChange(event.target.value)}
          placeholder="e.g. Hollow Knight"
          maxLength={100}
          autoComplete="off"
        />
      </label>

      <p className="search-status" role="status" tabIndex={-1} ref={statusRef}>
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

      {state.status === 'success' && state.totalPages > 1 && (
        <nav className="pagination" aria-label="Search result pages">
          <button type="button" onClick={() => goToPage(page - 1)} disabled={page === 1}>
            ← Previous
          </button>
          <span>
            Page {page} of {state.totalPages}
          </span>
          <button type="button" onClick={() => goToPage(page + 1)} disabled={page === state.totalPages}>
            Next →
          </button>
        </nav>
      )}

      <p className="sample-note">
        Game data from <a href="https://www.igdb.com">IGDB</a>.
        {isSample && ' Games you add go into the sample collection and last until you refresh. Sign up to save them.'}
      </p>
    </main>
  )
}
