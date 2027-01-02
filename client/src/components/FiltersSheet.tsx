import { useEffect, useRef, type MouseEvent } from 'react'
import type { FilterChoices } from '../lib/discoverFilters'
import { DiscoverFiltersPanel } from './DiscoverFiltersPanel'
import './FiltersSheet.css'

interface FiltersSheetProps {
  filters: FilterChoices
  onChange: (filters: FilterChoices) => void
  /** The button's text, such as "Show 46 games": the page knows the count. */
  doneLabel: string
  /** Called once the sheet has closed, however it closed. */
  onClose: () => void
}

// Discover's filters on phones: a sheet that slides up from the bottom, in a
// modal <dialog>.
//
// Like TrailerDialog, the page renders this only while it's open. showModal()
// keeps the rest of the page out of reach, closes on Escape, and puts focus
// back on the Filters button afterwards.
//
// Each choice applies straight away, so the games behind the sheet (and the
// count on the button) are always up to date; the button only closes it.
export function FiltersSheet({ filters, onChange, doneLabel, onClose }: FiltersSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  const close = () => dialogRef.current?.close()

  // A tap on the dimmed page above the sheet lands on the dialog element
  // itself, not on anything inside it: close.
  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) close()
  }

  return (
    <dialog ref={dialogRef} className="filters-sheet" aria-label="Filters" onClose={onClose} onClick={handleClick}>
      {/* A handle, as on native sheets. Decoration: Escape, the backdrop and
          the button all close it. */}
      <span className="filters-sheet-handle" aria-hidden="true" />
      <DiscoverFiltersPanel filters={filters} onChange={onChange} variant="sheet" />
      <button type="button" className="button-primary filters-sheet-done" onClick={close}>
        {doneLabel}
      </button>
    </dialog>
  )
}
