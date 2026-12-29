import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Game } from '../types/collection'
import { CoverArt } from './CoverArt'
import './GameLinks.css'

const gamePath = (game: Game) => `/games/${game.igdbId}`

// Every game card links to the game's page twice: from its title and from its
// cover. Only the title link is for keyboards and screen readers. The cover link
// is skipped by Tab (tabIndex -1) and hidden from screen readers (aria-hidden),
// so nobody tabs through, or hears, the same link twice. Mouse and touch users
// can still click the big cover.
//
// The card around them needs the class "game-card": hovering either link lights
// up both (see GameLinks.css).

export function TitleLink({ game }: { game: Game }) {
  return (
    <Link className="game-link" to={gamePath(game)}>
      {game.title}
    </Link>
  )
}

// children: anything drawn on top of the cover, like the collection's status badge.
export function CoverLink({ game, children }: { game: Game; children?: ReactNode }) {
  return (
    <Link className="cover-link" to={gamePath(game)} tabIndex={-1} aria-hidden="true">
      <CoverArt game={game} />
      {children}
    </Link>
  )
}
