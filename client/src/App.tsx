import { useRef, useState } from 'react'
import { SiteHeader } from './components/SiteHeader'
import { CollectionStats } from './components/CollectionStats'
import { StatusTabs } from './components/StatusTabs'
import { CollectionFiltersBar } from './components/CollectionFiltersBar'
import { CollectionList } from './components/CollectionList'
import { sampleCollection } from './data/sampleCollection'
import {
  filterCollection,
  getFilterOptions,
  hasActiveFilters,
  NO_FILTERS,
  type CollectionFilters,
} from './lib/filterCollection'
import { updateRating, updateStatus } from './lib/updateCollection'
import { countByStatus } from './lib/collectionStats'
import type { CollectionEntry, PlayStatus } from './types/collection'
import './App.css'

function App() {
  const [collection, setCollection] = useState<CollectionEntry[]>(sampleCollection)
  const [filters, setFilters] = useState<CollectionFilters>(NO_FILTERS)
  const resultsCountRef = useRef<HTMLParagraphElement>(null)

  // Derived during render, not stored in state, so they can never get out of sync.
  const { genres, platforms } = getFilterOptions(collection)
  const statusCounts = countByStatus(collection)
  const visibleEntries = filterCollection(collection, filters)

  // Functional updates (prev => ...) always start from the latest state,
  // even if several updates happen before React re-renders.
  function handleRatingChange(id: string, rating: number | null) {
    setCollection((prev) => updateRating(prev, id, rating))
  }

  // When the control someone just used is about to disappear, the browser would
  // drop keyboard focus back to the top of the page. The results count is always
  // on the page, so focus goes there instead.
  function focusResultsCount() {
    resultsCountRef.current?.focus({ preventScroll: true })
  }

  function handleStatusChange(id: string, status: PlayStatus) {
    setCollection((prev) => updateStatus(prev, id, status))
    const leavesCurrentView = filters.status !== null && filters.status !== status
    if (leavesCurrentView) focusResultsCount()
  }

  function handleClearFilters() {
    setFilters(NO_FILTERS)
    focusResultsCount()
  }

  return (
    <>
      <SiteHeader />

      <main className="page">
        <p className="breadcrumb">Your space / My collection</p>
        <h1>My Collection</h1>
        <p className="page-description">
          Your games, in one place. Keep playing, revisit favorites, or plan what’s next.
        </p>

        <CollectionStats total={collection.length} counts={statusCounts} />

        <StatusTabs
          selected={filters.status}
          total={collection.length}
          counts={statusCounts}
          onSelect={(status) => setFilters({ ...filters, status })}
        />

        <div className="toolbar">
          <CollectionFiltersBar
            filters={filters}
            genres={genres}
            platforms={platforms}
            onChange={setFilters}
          />
          {/* role="status" makes screen readers announce the new count after filtering. */}
          <p className="results-count" role="status" tabIndex={-1} ref={resultsCountRef}>
            Showing {visibleEntries.length} of {collection.length} games
          </p>
        </div>

        {visibleEntries.length > 0 ? (
          <CollectionList
            entries={visibleEntries}
            onRatingChange={handleRatingChange}
            onStatusChange={handleStatusChange}
          />
        ) : (
          <div className="empty-state">
            <p>No games match these filters.</p>
            {hasActiveFilters(filters) && (
              <button type="button" onClick={handleClearFilters}>
                Clear filters
              </button>
            )}
          </div>
        )}

        <p className="sample-note">
          Sample collection. Changes last until you refresh; saved collections arrive with accounts in M3.
        </p>
      </main>
    </>
  )
}

export default App
