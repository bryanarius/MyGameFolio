import type { Game } from '../types/collection'
import { CoverArt } from './CoverArt'
import './RatedCover.css'

// A cover with its rating in large numbers on the art, as on the collection's
// cover wall and the landing page's sample cards. The number is hidden from
// screen readers: each place that uses this says the rating in words instead.
export function RatedCover({ game, rating }: { game: Game; rating: number | null }) {
  return (
    <span className="rated-cover">
      <CoverArt game={game} />
      {rating !== null && (
        <span className="rated-cover-rating" aria-hidden="true">
          {rating}
        </span>
      )}
    </span>
  )
}
