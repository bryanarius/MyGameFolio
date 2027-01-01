import { isSortOption, SORT_LABELS, SORT_OPTIONS, type SortOption } from '../lib/sortCollection'

interface SortSelectProps {
  value: SortOption
  onChange: (option: SortOption) => void
}

export function SortSelect({ value, onChange }: SortSelectProps) {
  return (
    <div className="collection-sort">
      <label>
        Sort
        <select
          value={value}
          onChange={(event) => {
            const option = event.target.value
            if (isSortOption(option)) onChange(option)
          }}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {SORT_LABELS[option]}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
