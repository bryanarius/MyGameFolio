import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { screenshotUrl } from '../lib/screenshotUrl'
import './ScreenshotGallery.css'

// How many screenshots the grid shows before "+N".
const SHOWN = 3

interface ScreenshotGalleryProps {
  screenshots: string[]
  /** The game's title, for the images' descriptions. */
  title: string
}

// A row of screenshots. Picking one opens it full size in a <dialog>, with
// Previous and Next.
//
// showModal() gives a lot for free: the rest of the page can't be clicked or
// tabbed to while it's open, Escape closes it, and when it closes the browser
// puts focus back on the button that opened it.
export function ScreenshotGallery({ screenshots, title }: ScreenshotGalleryProps) {
  // Which screenshot is open, or null when the viewer is closed.
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const count = screenshots.length

  // React state says whether the viewer is open; the dialog is told to match.
  // showModal() and close() are browser methods, outside React's rendering, so
  // calling them is a side effect, which is what useEffect is for.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (openIndex !== null && !dialog.open) dialog.showModal()
    if (openIndex === null && dialog.open) dialog.close()
  }, [openIndex])

  if (count === 0) return null

  // Wraps around: Next on the last screenshot goes back to the first.
  const step = (by: number) => setOpenIndex((index) => (index === null ? null : (index + by + count) % count))

  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'ArrowRight') step(1)
    if (event.key === 'ArrowLeft') step(-1)
  }

  // A click on the dialog itself, not on anything inside it, is a click on the
  // dark backdrop around the picture: close, as most image viewers do.
  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) setOpenIndex(null)
  }

  return (
    <>
      {/* Only the first three in the grid: one large, two narrow. The viewer
          still steps through them all, and the last tile says how many more. */}
      <ul className="screenshot-grid">
        {screenshots.slice(0, SHOWN).map((url, index) => (
          <li key={url}>
            <button
              type="button"
              aria-label={`View screenshot ${index + 1} of ${count}`}
              onClick={() => setOpenIndex(index)}
            >
              <img src={screenshotUrl(url, 't_screenshot_med')} alt="" loading="lazy" />
              {/* The button's label already says "of 8", so this is for sighted users only. */}
              {index === SHOWN - 1 && count > SHOWN && (
                <span className="screenshot-more" aria-hidden="true">
                  +{count - SHOWN}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      {/* onClose also runs when the browser closes the dialog itself (Escape),
          so React's state always ends up matching. */}
      <dialog
        ref={dialogRef}
        className="screenshot-viewer"
        aria-label={`${title} screenshots`}
        onClose={() => setOpenIndex(null)}
        onKeyDown={handleKeyDown}
        onClick={handleClick}
      >
        {openIndex !== null && (
          <div className="screenshot-viewer-inner">
            <img
              src={screenshotUrl(screenshots[openIndex], 't_1080p')}
              alt={`${title}, screenshot ${openIndex + 1} of ${count}`}
            />
            <div className="screenshot-viewer-bar">
              <button type="button" onClick={() => step(-1)} aria-label="Previous screenshot" disabled={count < 2}>
                ‹
              </button>
              <p aria-live="polite">
                {openIndex + 1} / {count}
              </p>
              <button type="button" onClick={() => step(1)} aria-label="Next screenshot" disabled={count < 2}>
                ›
              </button>
              <button type="button" className="screenshot-viewer-close" onClick={() => setOpenIndex(null)}>
                Close
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  )
}
