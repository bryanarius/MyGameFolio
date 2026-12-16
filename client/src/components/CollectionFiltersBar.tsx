import { PLAY_STATUSES } from '../types/collection'
import type { CollectionFilters } from '../lib/filterCollection'
import { isPlayStatus, STATUS_LABELS } from '../lib/playStatus'

interface CollectionFiltersBarProps {
  filters: CollectionFilters
  genres: string[]
  platforms: string[]
  onChange: (filters: CollectionFilters) => void
}

// A controlled component: it shows whatever `filters` it's given and reports
// changes through `onChange`. The parent (App) owns the state.
export function CollectionFiltersBar({ filters, genres, platforms, onChange }: CollectionFiltersBarProps) {
  return (
    <div className="filters" role="group" aria-label="Filter collection">
      <label>
        Genre
        <select
          value={filters.genre ?? ''}
          onChange={(event) => onChange({ ...filters, genre: event.target.value || null })}
        >
          <option value="">All genres</option>
          {genres.map((genre) => (
            <option key={genre} value={genre}>
              {genre}
            </option>
          ))}
        </select>
      </label>

      <label>
        Platform
        <select
          value={filters.platform ?? ''}
          onChange={(event) => onChange({ ...filters, platform: event.target.value || null })}
        >
          <option value="">All platforms</option>
          {platforms.map((platform) => (
            <option key={platform} value={platform}>
              {platform}
            </option>
          ))}
        </select>
      </label>

      <label>
        Status
        <select
          value={filters.status ?? ''}
          onChange={(event) => {
            const value = event.target.value
            onChange({ ...filters, status: isPlayStatus(value) ? value : null })
          }}
        >
          <option value="">All statuses</option>
          {PLAY_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
