import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { CoverArt } from '../components/CoverArt'
import { EditGameModal } from '../components/EditGameModal'
import { ScreenshotGallery } from '../components/ScreenshotGallery'
import { LoadingMessage } from '../components/LoadingMessage'
import { TrailerDialog } from '../components/TrailerDialog'
import { VideoRow } from '../components/VideoRow'
import { useGameInfo } from '../hooks/useGameInfo'
import { usePageTitle } from '../hooks/usePageTitle'
import { STATUS_LABELS } from '../lib/playStatus'
import type { EntryEdits } from '../lib/updateCollection'
import type { CollectionEntry, Game, GameInfo } from '../types/collection'
import './GameDetailsPage.css'

// The id comes from the URL, so anyone can type anything there. Only plain
// digits are a real id; anything else is shown as "not found" without asking
// the server.
function parseIgdbId(value: string | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) return null
  const igdbId = Number(value)
  return Number.isSafeInteger(igdbId) && igdbId > 0 ? igdbId : null
}

// "January 25, 2018". The date has no time, so it's read as UTC, or a visitor
// west of London would see the day before.
const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' })

function formatDate(releaseDate: string | null): string {
  return releaseDate ? dateFormat.format(new Date(releaseDate)) : 'Unknown'
}

// What the page needs from the collection, passed down from App like the other pages.
interface CollectionProps {
  collection: CollectionEntry[]
  onAddGame: (game: Game) => Promise<void>
  onEditEntry: (id: string, edits: EntryEdits) => void
}

// /games/:igdbId. Split in two so the hooks below only run for a real id: hooks
// can't be called conditionally, but a component can be rendered conditionally.
export function GameDetailsPage(props: CollectionProps) {
  const igdbId = parseIgdbId(useParams().igdbId)
  if (igdbId === null) return <GameNotFound />
  // key: a new id starts a fresh page, with no state left over from the last game.
  return <GameDetails key={igdbId} igdbId={igdbId} {...props} />
}

function GameDetails({ igdbId, ...collectionProps }: CollectionProps & { igdbId: number }) {
  const { state, retry } = useGameInfo(igdbId)
  usePageTitle(state.status === 'success' ? state.game.title : 'Game details')

  if (state.status === 'loading') {
    return (
      <main className="page">
        <LoadingMessage label="Loading game…" />
      </main>
    )
  }
  if (state.status === 'notFound') return <GameNotFound />
  if (state.status === 'error') {
    return (
      <main className="page">
        <div className="empty-state" role="alert">
          <p>{state.message}</p>
          <button type="button" onClick={retry}>
            Try again
          </button>
        </div>
      </main>
    )
  }
  return <GameView game={state.game} {...collectionProps} />
}

function GameView({ game, collection, onAddGame, onEditEntry }: CollectionProps & { game: GameInfo }) {
  // Found on every render instead of stored, so a change made here (or on the
  // collection page) shows straight away.
  const entry = collection.find((candidate) => candidate.game.igdbId === game.igdbId)
  // While the server saves the game, so the button can say so and ignore extra clicks.
  const [adding, setAdding] = useState(false)
  // The modal and the trailer are only on the page while they're open.
  const [editing, setEditing] = useState(false)
  // Which video the player opens at, or null when it's closed.
  const [watching, setWatching] = useState<number | null>(null)

  async function handleAdd() {
    if (adding) return
    setAdding(true)
    try {
      await onAddGame(game)
    } finally {
      setAdding(false)
    }
  }

  // The art behind the hero: the first screenshot, or the cover if there are
  // none. It's decoration, so it has empty alt text.
  const backdrop = game.screenshots[0] ?? game.coverUrl

  return (
    <main className="game-page">
      <section className="game-hero" aria-labelledby="game-title">
        {backdrop && <img className="game-backdrop" src={backdrop} alt="" />}

        <div className="game-hero-inner">
          <div className="game-hero-cover">
            <CoverArt game={game} />
          </div>

          <div className="game-hero-text">
            <h1 id="game-title" data-length={titleLength(game.title)}>
              {game.title}
            </h1>
            <ul className="game-meta" aria-label="Year and genres">
              {game.releaseYear && <li>{game.releaseYear}</li>}
              {game.genres.map((genre) => (
                <li key={genre}>{genre}</li>
              ))}
            </ul>
            <div className="game-actions">
              {/* One button for both jobs: after adding, the same element becomes
                  Edit, so keyboard focus stays on it instead of being lost.
                  aria-disabled instead of disabled for the same reason. */}
              <button
                type="button"
                className="button-primary"
                aria-disabled={adding}
                onClick={entry ? () => setEditing(true) : handleAdd}
              >
                {entry ? 'Edit in collection' : adding ? 'Adding…' : 'Add to collection'}
              </button>
              {game.videos.length > 0 && (
                <button type="button" className="button-secondary" onClick={() => setWatching(0)}>
                  Play trailer
                </button>
              )}
            </div>
          </div>

          <div className="game-rating">
            <p className="game-rating-label">Your rating</p>
            <p className="game-rating-value">{entry?.rating ? `${entry.rating}/10` : 'Not rated'}</p>
            {entry ? (
              // Each status has a colour token, so the name picks its colour.
              <p className="game-rating-note" style={{ color: `var(--status-${entry.status})` }}>
                {STATUS_LABELS[entry.status]}
              </p>
            ) : (
              <p className="game-rating-note">Add it to rate it</p>
            )}
          </div>
        </div>
      </section>

      {entry && editing && <EditGameModal entry={entry} collection={collection} onSave={onEditEntry} onClose={() => setEditing(false)} />}
      {watching !== null && (
        <TrailerDialog videos={game.videos} title={game.title} startAt={watching} onClose={() => setWatching(null)} />
      )}

      <div className="page game-body">
        <div className="game-body-main">
          {game.screenshots.length > 0 && (
            <section className="game-section" aria-labelledby="screenshots-title">
              <h2 id="screenshots-title">Screenshots</h2>
              <ScreenshotGallery screenshots={game.screenshots} title={game.title} />
            </section>
          )}

          {/* With one video, Play trailer in the hero already covers it. */}
          {game.videos.length > 1 && (
            <section className="game-section" aria-labelledby="videos-title">
              <h2 id="videos-title">Videos</h2>
              <VideoRow videos={game.videos} onPlay={setWatching} />
            </section>
          )}

          {/* About on the left, the facts on the right; stacked on phones. */}
          <div className="game-about">
            <section className="game-section" aria-labelledby="about-title">
              <h2 id="about-title">About</h2>
              <p className="game-summary">{game.summary ?? 'IGDB has no description for this game yet.'}</p>
            </section>

            <section className="game-section" aria-labelledby="facts-title">
              {/* The design shows no heading here, but screen reader users jump
                  between headings, so it's still there, just not shown. */}
              <h2 id="facts-title" className="visually-hidden">
                Game information
              </h2>
              {/* A description list: each fact is a term (dt) and its value (dd). */}
              <dl className="game-facts">
                <div>
                  <dt>Released</dt>
                  <dd>{formatDate(game.releaseDate)}</dd>
                </div>
                <div>
                  <dt>Platforms</dt>
                  <dd>{game.platforms.join(', ') || 'Unknown'}</dd>
                </div>
                <div>
                  <dt>Genres</dt>
                  <dd>{game.genres.join(', ') || 'Unknown'}</dd>
                </div>
              </dl>
            </section>
          </div>
        </div>
      </div>
    </main>
  )
}

// The title is huge, which suits "Celeste" but would put "The Legend of Zelda:
// Ocarina of Time" on four lines, so longer titles get smaller (see the CSS).
// The limits are in characters: rough, but fonts make anything exact costly.
function titleLength(title: string): 'medium' | 'long' | undefined {
  if (title.length > 32) return 'long'
  if (title.length > 18) return 'medium'
  return undefined
}

function GameNotFound() {
  usePageTitle('Game not found')
  return (
    <main className="page">
      <h1>Game not found</h1>
      <p className="page-description">
        There’s no game at this address. <Link to="/discover">Search for one on Discover</Link>
      </p>
    </main>
  )
}
