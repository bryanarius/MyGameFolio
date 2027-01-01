import { Link } from 'react-router'
import { sampleCollection } from '../data/sampleCollection'
import { countByGenre } from '../lib/collectionStats'
import { STATUS_LABELS } from '../lib/playStatus'
import type { CollectionEntry } from '../types/collection'
import { BarList } from './BarList'
import { TitleLink } from './GameLinks'
import { RatedCover } from './RatedCover'
import './LandingTaste.css'

// The design's three cards, highest rating first: Zelda (10), Marvel Rivals (9)
// and Resident Evil Requiem (8). A game missing from the sample is skipped
// instead of breaking the page.
const SHOWN_IDS = [1029, 294041, 347668]
const shownEntries = SHOWN_IDS.flatMap((id) => sampleCollection.filter(({ game }) => game.igdbId === id))

// Worked out from the sample, the same way Gaming DNA works out yours, so the
// numbers are always true. Computed once, when the file loads: the sample never
// changes, so there's nothing to recompute on each render.
const topGenres = countByGenre(sampleCollection).slice(0, 4)
const formatShare = (count: number) => `${Math.round((count / sampleCollection.length) * 100)}%`

// "Your ratings show your taste.": what the app does with your games, shown
// with real cards from the sample collection. Logged-out visitors see that
// sample on My collection, so "Try the sample collection" goes there.
export function LandingTaste() {
  return (
    <section className="landing-taste" aria-labelledby="landing-taste-title">
      <div className="landing-taste-inner">
        <div className="landing-taste-text">
          <h2 id="landing-taste-title">Your ratings show your taste.</h2>
          <p>
            Mark each game as playing, backlog, completed, dropped or retired, and rate it out of 10. Gaming DNA then
            shows the genres and platforms you keep coming back to.
          </p>
          <Link className="landing-taste-link" to="/collection">
            Try the sample collection
          </Link>
        </div>

        <ul className="landing-taste-cards" aria-label="Sample games">
          {shownEntries.map((entry) => (
            <SampleCard key={entry.id} entry={entry} />
          ))}
        </ul>

        <div className="landing-taste-genres">
          <h3>Your top genres</h3>
          <BarList label="Top genres" items={topGenres} total={sampleCollection.length} formatValue={formatShare} />
          <p className="landing-taste-note">From the sample collection</p>
        </div>
      </div>
    </section>
  )
}

// Looks like a card on the cover wall, but it's only for show: no Edit modal.
// The rating on the art is hidden from screen readers, who hear it in words.
function SampleCard({ entry: { game, status, rating } }: { entry: CollectionEntry }) {
  const statusColour = `var(--status-${status})`
  return (
    <li className="landing-taste-card">
      <RatedCover game={game} rating={rating} />
      <span className="landing-taste-strip" style={{ background: statusColour }} aria-hidden="true" />
      <h3>
        <TitleLink game={game} />
      </h3>
      <p className="landing-taste-status" style={{ color: statusColour }}>
        {STATUS_LABELS[status]}
        <span className="visually-hidden">{rating === null ? ', not rated' : `, rated ${rating} out of 10`}</span>
      </p>
    </li>
  )
}
