import type { CountedValue } from '../lib/collectionStats'
import './BarList.css'

interface BarListProps {
  label: string
  items: CountedValue[]
  /** The number that counts as a full bar, such as the size of the collection. */
  total: number
  formatValue: (count: number) => string
}

// The bars are decoration for sighted users. The name and value are real text,
// so screen readers get the same information without them.
export function BarList({ label, items, total, formatValue }: BarListProps) {
  return (
    <ul className="bar-list" aria-label={label}>
      {items.map((item) => (
        <li key={item.name}>
          <span className="bar-name">{item.name}</span>{' '}
          <span className="bar-value">{formatValue(item.count)}</span>
          <span className="bar-track" aria-hidden="true">
            <span className="bar-fill" style={{ width: `${(item.count / total) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  )
}
