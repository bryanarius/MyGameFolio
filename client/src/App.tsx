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
import './App.css'

const { genres, platforms } = getFilterOptions(sampleCollection)

function App() {
  const [filters, setFilters] = useState<CollectionFilters>(NO_FILTERS)

  // Derived during render, not stored in state: the visible list is always
  // exactly "the collection, filtered", so it can never get out of sync.
  const visibleEntries = filterCollection(sampleCollection, filters)

  return (
    <main className="page">
      <h1>My Collection</h1>
      <p className="page-subtitle">
        Showing {visibleEntries.length} of {sampleCollection.length} games
      </p>

      <CollectionFiltersBar
        filters={filters}
        genres={genres}
        platforms={platforms}
        onChange={setFilters}
      />

      {visibleEntries.length > 0 ? (
        <CollectionList entries={visibleEntries} />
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
