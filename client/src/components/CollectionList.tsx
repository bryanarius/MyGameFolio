import type { CollectionEntry } from '../types/collection'
import type { EntryEdits } from '../lib/updateCollection'
import { CollectionCard } from './CollectionCard'
import './CollectionList.css'

interface CollectionListProps {
  entries: CollectionEntry[]
  onEdit: (id: string, edits: EntryEdits) => void
  onRemove: (id: string) => void
}

export function CollectionList({ entries, onEdit, onRemove }: CollectionListProps) {
  return (
    <ul className="collection-list" aria-label="Your collection">
      {entries.map((entry) => (
        <li key={entry.id}>
          <CollectionCard entry={entry} onEdit={onEdit} onRemove={onRemove} />
        </li>
      ))}
    </ul>
  )
}
