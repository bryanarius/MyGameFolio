import { useMemo, useRef, useState } from 'react'
import { DiscoverFiltersPanel } from '../components/DiscoverFiltersPanel'
import { FiltersSheet } from '../components/FiltersSheet'
import { SearchResult } from '../components/SearchResult'
import { useGameSearch, type SearchState } from '../hooks/useGameSearch'
import { usePageTitle } from '../hooks/usePageTitle'
import {
  isSort,
  NO_CHOICES,
  sortFor,
  SORT_OPTIONS,
  type DiscoverFilters,
  type FilterChoices,
  type Sort,
} from '../lib/discoverFilters'
import type { CollectionEntry, Game } from '../types/collection'
import './DiscoverPage.css'

// Matches PAGE_SIZE in server/src/games/router.ts.
const PAGE_SIZE = 20
// The most results a search returns (SEARCH_POOL in server/src/igdb/client.ts).
// Browsing has no limit: IGDB pages it.
const MAX_SEARCH_RESULTS = 200
// Matches the server: shorter text isn't searched for.
const MIN_LENGTH = 2

function statusText(state: SearchState, isSearch: boolean): string {
  switch (state.status) {
    case 'idle':
      return 'Results update as you type.'
    case 'loading':
      return state.isSlow ? 'Still searching. The server may be waking up, which can take a minute.' : 'Searching…'
    case 'error':
      return ''
    case 'success': {
      if (state.totalResults === 0) return 'No games found. Try a different title or fewer filters.'
      if (state.totalPages === 1) return `${state.totalResults} ${state.totalResults === 1 ? 'game' : 'games'} found`
      // The position of this page's first and last game among all the results.
      const first = (state.page - 1) * PAGE_SIZE + 1
      // toLocaleString adds the thousands separators: 36387 becomes "36,387".
      const count = state.totalResults.toLocaleString('en-US')
      // A search at its cap usually has more matches than the server sent.
      const total = isSearch && state.totalResults >= MAX_SEARCH_RESULTS ? `the top ${count}` : count
      return `Showing ${first}–${first + state.games.length - 1} of ${total} games`
    }
  }
}

// The phone filters sheet's button. The filters apply as they're tapped, so
// this is the count for what's showing right now, not a guess.
function sheetDoneLabel(state: SearchState): string {
  if (state.status === 'loading') return 'Searching…'
  if (state.status !== 'success') return 'Show games'
  if (state.totalResults === 0) return 'No games match'
  const count = state.totalResults.toLocaleString('en-US')
  return `Show ${count} ${state.totalResults === 1 ? 'game' : 'games'}`
}

interface DiscoverPageProps {
  collection: CollectionEntry[]
  /** Resolves once the game is added (or adding failed and the app showed why). */
  onAddGame: (game: Game) => Promise<void>
}

export function DiscoverPage({ collection, onAddGame }: DiscoverPageProps) {
  usePageTitle('Discover')
  const [text, setText] = useState('')
  const [page, setPage] = useState(1)
  const [choices, setChoices] = useState<FilterChoices>(NO_CHOICES)
  // Phones only: whether the filters sheet is open. On wider screens the
  // sidebar is always there and the button is hidden (DiscoverPage.css).
  const [filtersOpen, setFiltersOpen] = useState(false)
  // Shown on the button, so a closed panel still says filters are on.
  const choiceCount = (choices.genre ? 1 : 0) + choices.platforms.length
  // null until the visitor picks a sort: then it follows the text (see sortFor).
  const [chosenSort, setChosenSort] = useState<Sort | null>(null)
  const hasText = text.trim().length >= MIN_LENGTH
  const sort = sortFor(chosenSort, hasText)
  // useMemo keeps the same object until a choice or the sort changes. A new object
  // on every render would make useGameSearch's effect run, and search, every render.
  const filters = useMemo<DiscoverFilters>(() => ({ ...choices, sort }), [choices, sort])
  const { state, retry } = useGameSearch(text, page, filters)
  const statusRef = useRef<HTMLParagraphElement>(null)

  // New text is a new search, so it starts again on page 1. Done here, in the
  // event handler, rather than in an effect that watches the text: one update,
  // and no render with the new text but the old page.
  function handleTextChange(value: string) {
    setText(value)
    setPage(1)
  }

  // A different list, so back to page 1, for the same reason as new text.
  function handleChoicesChange(next: FilterChoices) {
    setChoices(next)
    setPage(1)
  }

  function handleSortChange(next: Sort) {
    setChosenSort(next)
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
    <main className="page discover-page">
      <h1>Discover</h1>

      <div className="discover-controls">
        {/* The label is hidden: the magnifier and placeholder already say what
            the box is for, but screen readers still need a name for it. */}
        <label className="search-field">
          <span className="visually-hidden">Search by title</span>
          <span className="search-box">
            <input
              type="search"
              value={text}
              onChange={(event) => handleTextChange(event.target.value)}
              placeholder="Search games by title"
              maxLength={100}
              autoComplete="off"
            />
          </span>
        </label>

        {/* aria-haspopup tells screen readers this opens a dialog. */}
        <button
          type="button"
          className="filters-toggle"
          aria-haspopup="dialog"
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen(true)}
        >
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M2 4h7M13 4h1M2 12h1M7 12h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="11" cy="4" r="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="5" cy="12" r="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          Filters{choiceCount > 0 && ` (${choiceCount})`}
        </button>

        <label className="sort-field">
          {/* On phones this sits inside the dropdown ("Sort: Trending"). */}
          <span className="sort-label">Sort</span>
          <select
            value={sort}
            onChange={(event) => {
              const value = event.target.value
              if (isSort(value)) handleSortChange(value)
            }}
          >
            {/* Best match only makes sense with something typed. */}
            {SORT_OPTIONS.filter(({ value }) => hasText || value !== 'relevance').map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="discover-layout">
        <DiscoverFiltersPanel filters={choices} onChange={handleChoicesChange} variant="sidebar" />

        <div className="discover-results">
          {/* Above the games it describes, in the results column. */}
          <p className="search-status" role="status" tabIndex={-1} ref={statusRef}>
            {statusText(state, hasText)}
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
        </div>
      </div>

      {filtersOpen && (
        <FiltersSheet
          filters={choices}
          onChange={handleChoicesChange}
          doneLabel={sheetDoneLabel(state)}
          onClose={() => setFiltersOpen(false)}
        />
      )}
    </main>
  )
}
