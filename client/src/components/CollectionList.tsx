import type { CollectionEntry, PlayStatus } from '../types/collection'
import { CollectionCard } from './CollectionCard'

interface CollectionListProps {
  entries: CollectionEntry[]
  onRatingChange: (id: string, rating: number | null) => void
  onStatusChange: (id: string, status: PlayStatus) => void
}

export function CollectionList({ entries, onRatingChange, onStatusChange }: CollectionListProps) {
  return (
    <ul className="collection-list" aria-label="Your collection">
      {entries.map((entry) => (
        <li key={entry.id}>
          <CollectionCard
            entry={entry}
            onRatingChange={onRatingChange}
            onStatusChange={onStatusChange}
          />
        </li>
      ))}
    </ul>
  )
}
