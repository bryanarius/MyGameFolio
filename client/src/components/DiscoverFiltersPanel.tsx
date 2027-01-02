import { GENRE_OPTIONS, NO_CHOICES, PLATFORM_OPTIONS, type FilterChoices, type Platform } from '../lib/discoverFilters'
import './DiscoverFiltersPanel.css'

interface DiscoverFiltersPanelProps {
  filters: FilterChoices
  onChange: (filters: FilterChoices) => void
  /** Phones only: shown or folded away. Wider screens always show it (see the CSS). */
  open: boolean
}

// The Filters sidebar: one genre (radio buttons) and any number of platforms
// (checkboxes). It holds no state of its own: the page owns the filters, since
// the search needs them too. This component only shows them and reports changes.
export function DiscoverFiltersPanel({ filters, onChange, open }: DiscoverFiltersPanelProps) {
  const { genre, platforms } = filters
  const hasChoices = genre !== null || platforms.length > 0

  // A new array with the platform added or taken out; the old one is never changed.
  function togglePlatform(platform: Platform) {
    const next = platforms.includes(platform)
      ? platforms.filter((chosen) => chosen !== platform)
      : [...platforms, platform]
    onChange({ ...filters, platforms: next })
  }

  return (
    <aside
      id="discover-filters"
      className={open ? 'discover-filters is-open' : 'discover-filters'}
      aria-labelledby="filters-title"
    >
      {/* On wide screens the "Filters" heading is hidden (the sidebar is plainly
          filters), but it still names the panel for screen readers. */}
      <div className="discover-filters-header">
        <h2 id="filters-title">Filters</h2>
        {/* Only there when there's something to reset. The sort is left alone:
            it's next to the search box, not part of this panel. */}
        {hasChoices && (
          <button type="button" onClick={() => onChange(NO_CHOICES)}>
            Reset
          </button>
        )}
      </div>

      <fieldset>
        <legend>Genre</legend>
        <label>
          <input type="radio" name="genre" checked={genre === null} onChange={() => onChange({ ...filters, genre: null })} />
          All genres
        </label>
        {GENRE_OPTIONS.map(({ value, label }) => (
          <label key={value}>
            <input
              type="radio"
              name="genre"
              checked={genre === value}
              onChange={() => onChange({ ...filters, genre: value })}
            />
            {label}
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend>Platform</legend>
        {PLATFORM_OPTIONS.map(({ value, label }) => (
          <label key={value}>
            <input type="checkbox" checked={platforms.includes(value)} onChange={() => togglePlatform(value)} />
            {label}
          </label>
        ))}
      </fieldset>
    </aside>
  )
}
