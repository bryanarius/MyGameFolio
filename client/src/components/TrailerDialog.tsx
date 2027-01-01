import { useEffect, useRef, type MouseEvent } from 'react'
import type { GameVideo } from '../types/collection'
import { VideoPlayer } from './VideoPlayer'
import './TrailerDialog.css'

interface TrailerDialogProps {
  videos: GameVideo[]
  /** The game's title, to name the dialog. */
  title: string
  /** Called once the dialog has closed, however it closed. */
  onClose: () => void
}

// The game page's trailer, playing in a modal <dialog>.
//
// Like EditGameModal, the page renders this only while it's open. Closing it
// removes it, and with it YouTube's iframe, so the video stops: there's no
// player API to call.
export function TrailerDialog({ videos, title, onClose }: TrailerDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  // Open as soon as it appears. showModal() keeps the rest of the page out of
  // reach, closes on Escape, and puts focus back on Play trailer afterwards.
  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  const close = () => dialogRef.current?.close()

  // A click on the dark backdrop lands on the dialog element itself, not on
  // anything inside it: close, as most video pop-ups do.
  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) close()
  }

  return (
    <dialog
      ref={dialogRef}
      className="trailer-dialog"
      aria-label={`${title} trailer`}
      onClose={onClose}
      onClick={handleClick}
    >
      <button type="button" className="trailer-dialog-close" onClick={close}>
        Close
      </button>
      <VideoPlayer videos={videos} startPlaying />
    </dialog>
  )
}
