import type { CollectionFilters } from '../lib/filterCollection'

interface CollectionFiltersBarProps {
  filters: CollectionFilters
  genres: string[]
  platforms: string[]
  onChange: (filters: CollectionFilters) => void
}

// A controlled component: it shows whatever `filters` it's given and reports
// changes through `onChange`. The parent (App) owns the state.
// Status is filtered by the StatusTabs above, so this bar handles genre and platform.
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
    </div>
  )
}
