import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { StatusChips } from '../components/StatusChips'
import { CollectionFiltersBar } from '../components/CollectionFiltersBar'
import { SortSelect } from '../components/SortSelect'
import { CollectionList } from '../components/CollectionList'
import { usePageTitle } from '../hooks/usePageTitle'
import {
  filterCollection,
  getFilterOptions,
  hasActiveFilters,
  NO_FILTERS,
  type CollectionFilters,
} from '../lib/filterCollection'
import { sortCollection, type SortOption } from '../lib/sortCollection'
import { collectionSummary, countByStatus } from '../lib/collectionStats'
import type { EntryEdits } from '../lib/updateCollection'
import type { CollectionEntry, PlayStatus } from '../types/collection'
import './CollectionPage.css'

interface CollectionPageProps {
  collection: CollectionEntry[]
  onRatingChange: (id: string, rating: number | null) => void
  onStatusChange: (id: string, status: PlayStatus) => void
  onEdit: (id: string, edits: EntryEdits) => void
  onRemove: (id: string) => void
}

export function CollectionPage({ collection, onRatingChange, onStatusChange, onEdit, onRemove }: CollectionPageProps) {
  usePageTitle('My collection')
  const [filters, setFilters] = useState<CollectionFilters>(NO_FILTERS)
  const [sort, setSort] = useState<SortOption>('added')
  // Genre and Platform live behind the Filters button, as most people only use status.
  const [filtersOpen, setFiltersOpen] = useState(false)
  const resultsCountRef = useRef<HTMLParagraphElement>(null)

  // Derived during render, not stored in state, so they can never get out of sync.
  const { genres, platforms } = getFilterOptions(collection)
  const statusCounts = countByStatus(collection)
  const visibleEntries = sortCollection(filterCollection(collection, filters), sort)
  // How many of the hidden filters are set, shown on the button so they're never forgotten.
  const hiddenFilterCount = [filters.genre, filters.platform].filter(Boolean).length

  // When the control someone just used is about to disappear, the browser would
  // drop keyboard focus back to the top of the page. The results count is always
  // on the page, so focus goes there instead.
  function focusResultsCount() {
    resultsCountRef.current?.focus({ preventScroll: true })
  }

  function handleStatusChange(id: string, status: PlayStatus) {
    onStatusChange(id, status)
    const leavesCurrentView = filters.status !== null && filters.status !== status
    if (leavesCurrentView) focusResultsCount()
  }

  // Same idea for an edit whose new status moves the card out of the current tab.
  function handleEdit(id: string, edits: EntryEdits) {
    onEdit(id, edits)
    const leavesCurrentView = filters.status !== null && filters.status !== edits.status
    if (leavesCurrentView) focusResultsCount()
  }

  // The removed card, and the button that was focused, disappear, so focus moves
  // to the results count, which also tells screen readers the new total.
  function handleRemove(id: string) {
    onRemove(id)
    focusResultsCount()
  }

  function handleClearFilters() {
    setFilters(NO_FILTERS)
    focusResultsCount()
  }

  return (
    <main className="page collection-page">
      <div className="collection-heading">
        <h1>My collection</h1>
        <p className="collection-summary">{collectionSummary(collection)}</p>
      </div>

      <div className="collection-toolbar">
        <StatusChips
          selected={filters.status}
          total={collection.length}
          counts={statusCounts}
          onSelect={(status) => setFilters({ ...filters, status })}
        />
        <div className="collection-controls">
          {/* A disclosure, like the header's menus: aria-expanded says whether
              the panel it controls is open. */}
          <button
            type="button"
            className="filters-button"
            aria-expanded={filtersOpen}
            aria-controls="collection-filters"
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            Filters{hiddenFilterCount > 0 && ` · ${hiddenFilterCount}`}
          </button>
          <SortSelect value={sort} onChange={setSort} />
        </div>
      </div>

      {/* hidden, not left out: the button's aria-controls always points at
          something, and the selects keep their place when it opens again. */}
      <div id="collection-filters" className="collection-filters" hidden={!filtersOpen}>
        <CollectionFiltersBar filters={filters} genres={genres} platforms={platforms} onChange={setFilters} />
      </div>

      {/* role="status" makes screen readers announce the new count after filtering. */}
      <p className="results-count" role="status" tabIndex={-1} ref={resultsCountRef}>
        Showing {visibleEntries.length} of {collection.length} games
      </p>

      {collection.length === 0 ? (
        <div className="empty-state">
          <p>Your collection is empty. Find games you’ve played, or want to play, on Discover.</p>
          <Link className="empty-state-link" to="/discover">
            Discover games
          </Link>
        </div>
      ) : visibleEntries.length > 0 ? (
        <CollectionList
          entries={visibleEntries}
          onRatingChange={onRatingChange}
          onStatusChange={handleStatusChange}
          onEdit={handleEdit}
          onRemove={handleRemove}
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
    </main>
  )
}
