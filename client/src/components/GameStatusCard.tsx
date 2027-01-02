import { STATUS_LABELS } from '../lib/playStatus'
import type { CollectionEntry } from '../types/collection'
import { TitleLink } from './GameLinks'
import { RatedCover } from './RatedCover'
import './GameStatusCard.css'

// A game from a collection, shown the way the cover wall shows it (the cover
// with the rating on the art, a strip and the status in the status colour),
// but only for show: no Edit modal. Used by the landing page's sample cards and
// Gaming DNA's top-rated games. It's an <li>, so put it in a list.
//
// The rating on the art is hidden from screen readers; they hear it in words
// in the status line instead.
export function GameStatusCard({ entry: { game, status, rating } }: { entry: CollectionEntry }) {
  const statusColour = `var(--status-${status})`
  return (
    <li className="game-status-card">
      <RatedCover game={game} rating={rating} />
      <span className="game-status-card-strip" style={{ background: statusColour }} aria-hidden="true" />
      <h3>
        <TitleLink game={game} />
      </h3>
      <p className="game-status-card-status" style={{ color: statusColour }}>
        {STATUS_LABELS[status]}
        <span className="visually-hidden">{rating === null ? ', not rated' : `, rated ${rating} out of 10`}</span>
      </p>
    </li>
  )
}
