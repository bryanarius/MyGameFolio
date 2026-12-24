import type { CollectionEntry, PlayStatus } from '../types/collection'
import { CollectionCard } from './CollectionCard'
import './CollectionList.css'

interface CollectionListProps {
  entries: CollectionEntry[]
  onRatingChange: (id: string, rating: number | null) => void
  onStatusChange: (id: string, status: PlayStatus) => void
  onRemove: (id: string) => void
}

export function CollectionList({ entries, onRatingChange, onStatusChange, onRemove }: CollectionListProps) {
  return (
    <ul className="collection-list" aria-label="Your collection">
      {entries.map((entry) => (
        <li key={entry.id}>
          <CollectionCard
            entry={entry}
            onRatingChange={onRatingChange}
            onStatusChange={onStatusChange}
            onRemove={onRemove}
          />
        </li>
      ))}
    </ul>
  )
}
