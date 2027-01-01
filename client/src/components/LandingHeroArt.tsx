import { Link } from 'react-router'
import { useGameInfo } from '../hooks/useGameInfo'
import type { Game } from '../types/collection'
import './LandingHeroArt.css'

// The landing hero's backdrop: the first screenshot of a trending game, and an
// "On screen: …" link to that game's page, so the art always says what it is.
//
// The trending list has covers but no screenshots, so this loads the game's
// details (the same request its page makes). The hero's text doesn't wait for
// it: until the screenshot arrives, or if there isn't one, this shows nothing.
export function LandingHeroArt({ game }: { game: Game }) {
  const { state } = useGameInfo(game.igdbId)
  const screenshot = state.status === 'success' ? state.game.screenshots[0] : undefined
  if (!screenshot) return null

  return (
    <>
      {/* Decoration: the link below names the game. */}
      <img className="landing-hero-backdrop" src={screenshot} alt="" />
      <div className="landing-hero-credit">
        <p>
          On screen: <Link to={`/games/${game.igdbId}`}>{game.title}</Link>
        </p>
      </div>
    </>
  )
}
