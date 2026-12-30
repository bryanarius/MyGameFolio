import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { StatTiles } from '../components/StatTiles'
import { StatusTabs } from '../components/StatusTabs'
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
import { countByStatus } from '../lib/collectionStats'
import { STATUS_LABELS } from '../lib/playStatus'
import type { EntryEdits } from '../lib/updateCollection'
import { PLAY_STATUSES, type CollectionEntry, type PlayStatus } from '../types/collection'
import './CollectionPage.css'

interface CollectionPageProps {
  collection: CollectionEntry[]
  onRatingChange: (id: string, rating: number | null) => void
  onStatusChange: (id: string, status: PlayStatus) => void
  onEdit: (id: string, edits: EntryEdits) => void
  onRemove: (id: string) => void
}

export function CollectionPage({ collection, onRatingChange, onStatusChange, onEdit, onRemove }: CollectionPageProps) {
  usePageTitle('My Collection')
  const [filters, setFilters] = useState<CollectionFilters>(NO_FILTERS)
  const [sort, setSort] = useState<SortOption>('added')
  const resultsCountRef = useRef<HTMLParagraphElement>(null)

  // Derived during render, not stored in state, so they can never get out of sync.
  const { genres, platforms } = getFilterOptions(collection)
  const statusCounts = countByStatus(collection)
  const visibleEntries = sortCollection(filterCollection(collection, filters), sort)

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
    <main className="page">
      <p className="breadcrumb">Your space / My collection</p>
      <h1>My Collection</h1>
      <p className="page-description">
        Your games, in one place. Keep playing, revisit favorites, or plan what’s next.
      </p>

      <StatTiles
        stats={[
          { label: 'Games saved', value: collection.length },
          ...PLAY_STATUSES.map((status) => ({ label: STATUS_LABELS[status], value: statusCounts[status] })),
        ]}
      />

      <StatusTabs
        selected={filters.status}
        total={collection.length}
        counts={statusCounts}
        onSelect={(status) => setFilters({ ...filters, status })}
      />

      <div className="toolbar">
        <div className="toolbar-controls">
          <CollectionFiltersBar filters={filters} genres={genres} platforms={platforms} onChange={setFilters} />
          <SortSelect value={sort} onChange={setSort} />
        </div>
        {/* role="status" makes screen readers announce the new count after filtering. */}
        <p className="results-count" role="status" tabIndex={-1} ref={resultsCountRef}>
          Showing {visibleEntries.length} of {collection.length} games
        </p>
      </div>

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
