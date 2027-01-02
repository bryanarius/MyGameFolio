import { useId } from 'react'
import { GENRE_OPTIONS, NO_CHOICES, PLATFORM_OPTIONS, type FilterChoices, type Platform } from '../lib/discoverFilters'
import './DiscoverFiltersPanel.css'

interface DiscoverFiltersPanelProps {
  filters: FilterChoices
  onChange: (filters: FilterChoices) => void
  /**
   * sidebar: the wide-screen column beside the games (an <aside>).
   * sheet: the same choices as tappable chips, inside the phone FiltersSheet.
   */
  variant: 'sidebar' | 'sheet'
}

// The Discover filters: one genre (radio buttons) and any number of platforms
// (checkboxes). It holds no state of its own: the page owns the filters, since
// the search needs them too. This component only shows them and reports changes.
//
// On phones two copies can exist at once (the hidden sidebar and the open
// sheet), so the ids and the radio group's name come from useId: each copy
// gets its own, and checking a radio in one can't uncheck it in the other.
export function DiscoverFiltersPanel({ filters, onChange, variant }: DiscoverFiltersPanelProps) {
  const { genre, platforms } = filters
  const hasChoices = genre !== null || platforms.length > 0
  const id = useId()
  const titleId = `${id}-title`

  // A new array with the platform added or taken out; the old one is never changed.
  function togglePlatform(platform: Platform) {
    const next = platforms.includes(platform)
      ? platforms.filter((chosen) => chosen !== platform)
      : [...platforms, platform]
    onChange({ ...filters, platforms: next })
  }

  const content = (
    <>
      <div className="discover-filters-header">
        {/* Hidden in the sidebar (it's plainly filters there, and the design
            has no heading), but it still names the sidebar for screen readers.
            The sheet shows it. */}
        <h2 id={titleId}>Filters</h2>
        {/* Only there when there's something to reset. The sort is left alone:
            it's next to the search box, not part of this panel. */}
        {hasChoices && (
          <button type="button" className="discover-filters-reset" onClick={() => onChange(NO_CHOICES)}>
            Reset
          </button>
        )}
      </div>

      <fieldset>
        <legend>Genre</legend>
        <label>
          <input
            type="radio"
            name={`${id}-genre`}
            checked={genre === null}
            onChange={() => onChange({ ...filters, genre: null })}
          />
          All genres
        </label>
        {GENRE_OPTIONS.map(({ value, label }) => (
          <label key={value}>
            <input
              type="radio"
              name={`${id}-genre`}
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
    </>
  )

  // The sheet is already a dialog named "Filters", so inside it this is a plain
  // div; as a sidebar it's an <aside> (a "complementary" region) of its own.
  return variant === 'sidebar' ? (
    <aside id="discover-filters" className="discover-filters" aria-labelledby={titleId}>
      {content}
    </aside>
  ) : (
    <div className="discover-filters discover-filters-sheet">{content}</div>
  )
}
