import { Link, useParams } from 'react-router'
import { CoverArt } from '../components/CoverArt'
import { LoadingMessage } from '../components/LoadingMessage'
import { useGameInfo } from '../hooks/useGameInfo'
import { usePageTitle } from '../hooks/usePageTitle'
import type { GameInfo } from '../types/collection'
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

// /games/:igdbId. Split in two so the hooks below only run for a real id: hooks
// can't be called conditionally, but a component can be rendered conditionally.
export function GameDetailsPage() {
  const igdbId = parseIgdbId(useParams().igdbId)
  if (igdbId === null) return <GameNotFound />
  // key: a new id starts a fresh page, with no state left over from the last game.
  return <GameDetails key={igdbId} igdbId={igdbId} />
}

function GameDetails({ igdbId }: { igdbId: number }) {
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
  return <GameView game={state.game} />
}

function GameView({ game }: { game: GameInfo }) {
  return (
    <main className="page game-page">
      <nav className="game-trail" aria-label="Breadcrumb">
        <Link to="/discover">Discover Games</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{game.title}</span>
      </nav>

      <section className="game-hero" aria-labelledby="game-title">
        <div className="game-hero-text">
          <p className="breadcrumb">Game details</p>
          <h1 id="game-title">{game.title}</h1>
          {game.genres.length > 0 && <p className="game-genres">{game.genres.join(' · ')}</p>}
          {game.platforms.length > 0 && (
            <ul className="game-platforms" aria-label="Platforms">
              {game.platforms.map((platform) => (
                <li key={platform}>{platform}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="game-hero-cover">
          <CoverArt game={game} />
        </div>
      </section>

      <section className="game-section" aria-labelledby="about-title">
        <h2 id="about-title">About this game</h2>
        <p className="game-summary">{game.summary ?? 'IGDB has no description for this game yet.'}</p>
      </section>

      <section className="game-section" aria-labelledby="facts-title">
        <h2 id="facts-title">Game information</h2>
        {/* A description list: each fact is a term (dt) and its value (dd). */}
        <dl className="game-facts">
          <div>
            <dt>Release date</dt>
            <dd>{formatDate(game.releaseDate)}</dd>
          </div>
          <div>
            <dt>Genres</dt>
            <dd>{game.genres.join(', ') || 'Unknown'}</dd>
          </div>
          <div>
            <dt>Platforms</dt>
            <dd>{game.platforms.join(', ') || 'Unknown'}</dd>
          </div>
        </dl>
      </section>
    </main>
  )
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
