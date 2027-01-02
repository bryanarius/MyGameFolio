import type { CollectionEntry } from '../types/collection'
import type { EntryEdits } from '../lib/updateCollection'
import { CollectionCard } from './CollectionCard'
import './CollectionList.css'

interface CollectionListProps {
  /** The games to show, after filtering. */
  entries: CollectionEntry[]
  /** The whole collection, for the Edit modal's default platform. */
  collection: CollectionEntry[]
  onEdit: (id: string, edits: EntryEdits) => void
  onRemove: (id: string) => void
}

export function CollectionList({ entries, collection, onEdit, onRemove }: CollectionListProps) {
  return (
    <ul className="collection-list" aria-label="Your collection">
      {entries.map((entry) => (
        <li key={entry.id}>
          <CollectionCard entry={entry} collection={collection} onEdit={onEdit} onRemove={onRemove} />
        </li>
      ))}
    </ul>
  )
}
