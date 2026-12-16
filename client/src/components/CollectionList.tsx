import type { CollectionEntry } from '../types/collection'
import { CollectionCard } from './CollectionCard'

interface CollectionListProps {
  entries: CollectionEntry[]
}

export function CollectionList({ entries }: CollectionListProps) {
  return (
    <ul className="collection-list" aria-label="Your collection">
      {entries.map((entry) => (
        <li key={entry.id}>
          <CollectionCard entry={entry} />
        </li>
      ))}
    </ul>
  )
}
