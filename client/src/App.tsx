import { useState } from 'react'
import { CollectionList } from './components/CollectionList'
import { CollectionFiltersBar } from './components/CollectionFiltersBar'
import { sampleCollection } from './data/sampleCollection'
import {
  filterCollection,
  getFilterOptions,
  hasActiveFilters,
  NO_FILTERS,
  type CollectionFilters,
} from './lib/filterCollection'
import { updateRating, updateStatus } from './lib/updateCollection'
import type { CollectionEntry, PlayStatus } from './types/collection'
import './App.css'

function App() {
  const [collection, setCollection] = useState<CollectionEntry[]>(sampleCollection)
  const [filters, setFilters] = useState<CollectionFilters>(NO_FILTERS)

  // Derived during render, not stored in state, so they can never get out of sync.
  const { genres, platforms } = getFilterOptions(collection)
  const visibleEntries = filterCollection(collection, filters)

  // Functional updates (prev => ...) always start from the latest state,
  // even if several updates happen before React re-renders.
  function handleRatingChange(id: string, rating: number | null) {
    setCollection((prev) => updateRating(prev, id, rating))
  }

  function handleStatusChange(id: string, status: PlayStatus) {
    setCollection((prev) => updateStatus(prev, id, status))
  }

  return (
    <main className="page">
      <h1>My Collection</h1>
      <p className="page-subtitle">
        Showing {visibleEntries.length} of {collection.length} games
      </p>

      <CollectionFiltersBar
        filters={filters}
        genres={genres}
        platforms={platforms}
        onChange={setFilters}
      />

      {visibleEntries.length > 0 ? (
        <CollectionList
          entries={visibleEntries}
          onRatingChange={handleRatingChange}
          onStatusChange={handleStatusChange}
        />
      ) : (
        <div className="empty-state" role="status">
          <p>No games match these filters.</p>
          {hasActiveFilters(filters) && (
            <button type="button" onClick={() => setFilters(NO_FILTERS)}>
              Clear filters
            </button>
          )}
        </div>
      )}
    </main>
  )
}

export default App
