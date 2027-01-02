import { BarList } from '../components/BarList'
import { GameStatusCard } from '../components/GameStatusCard'
import { StatusBar } from '../components/StatusBar'
import { usePageTitle } from '../hooks/usePageTitle'
import {
  averageRating,
  completionRate,
  countByGenre,
  countByPlatform,
  countByStatus,
  topRated,
} from '../lib/collectionStats'
import { tasteSummary } from '../lib/tasteSummary'
import type { CollectionEntry } from '../types/collection'
import './GamingDnaPage.css'

const formatPercent = (share: number) => `${Math.round(share * 100)}%`
const formatGames = (count: number) => `${count} ${count === 1 ? 'game' : 'games'}`
// The design shows the top five of each; the rest are small slivers.
const BARS_SHOWN = 5

interface GamingDnaPageProps {
  collection: CollectionEntry[]
  isSample: boolean
}

export function GamingDnaPage({ collection, isSample }: GamingDnaPageProps) {
  usePageTitle('Gaming DNA')

  const total = collection.length
  const average = averageRating(collection)
  const completion = completionRate(collection)
  const favorites = topRated(collection, 4)
  const summary = tasteSummary(collection)
  const platforms = countByPlatform(collection)
  // Games still waiting for a platform: they aren't in the platform bars.
  const withoutPlatform = collection.filter((entry) => entry.playedOn.length === 0).length
  // The hero's backdrop: the favourite game's cover, blurred into colour.
  const backdrop = favorites[0]?.game.coverUrl ?? null

  return (
    <main className="dna-page">
      <section className="dna-hero" aria-labelledby="dna-title">
        {/* Decoration only: the cover is shown properly further down. */}
        {backdrop && <img className="dna-hero-backdrop" src={backdrop} alt="" />}
        <div className="dna-hero-inner">
          <h1 id="dna-title">Gaming DNA</h1>
          {summary && <p className="dna-summary">{summary}</p>}
          {total > 0 && (
            // Each pair is term then value, as a <dl> should be; the CSS shows
            // the number on top.
            <dl className="dna-stats">
              <div>
                <dt>games tracked</dt>
                <dd>{total}</dd>
              </div>
              <div>
                <dt>average rating</dt>
                <dd>{average === null ? '—' : average.toFixed(1)}</dd>
              </div>
              <div>
                <dt>completion rate</dt>
                <dd>{completion === null ? '—' : formatPercent(completion)}</dd>
              </div>
            </dl>
          )}
        </div>
      </section>

      <div className="page dna-sections">
        {total === 0 ? (
          <div className="empty-state">
            <p>Add games to see your stats.</p>
          </div>
        ) : (
          <>
            <section aria-labelledby="dna-status-title">
              <h2 id="dna-status-title">Where your games stand</h2>
              <StatusBar counts={countByStatus(collection)} />
              <p className="dna-note">
                Completion rate is completed games out of completed plus dropped. Playing, backlog and retired games
                don’t count either way.
              </p>
            </section>

            <div className="dna-columns">
              <section aria-labelledby="dna-genres-title">
                <h2 id="dna-genres-title">Favorite genres</h2>
                <p className="dna-subtitle">Share of your games that include each genre</p>
                <BarList
                  label="Favorite genres"
                  items={countByGenre(collection).slice(0, BARS_SHOWN)}
                  total={total}
                  formatValue={(count) => formatPercent(count / total)}
                />
                <p className="dna-note">A game can have several genres, so these can add up to more than 100%.</p>
              </section>

              <section aria-labelledby="dna-platforms-title">
                <h2 id="dna-platforms-title">Your platforms</h2>
                <p className="dna-subtitle">The system you play each game on</p>
                {platforms.length > 0 && (
                  <BarList
                    label="Your platforms"
                    items={platforms.slice(0, BARS_SHOWN)}
                    total={total}
                    formatValue={formatGames}
                  />
                )}
                {withoutPlatform > 0 && (
                  <p className="dna-note">
                    {withoutPlatform === total
                      ? 'Choose the platform you play each game on, in its Edit window, to see them here.'
                      : `${formatGames(withoutPlatform)} ${withoutPlatform === 1 ? 'has' : 'have'} no platform chosen yet. Choose one in the game’s Edit window.`}
                  </p>
                )}
              </section>
            </div>

            <section aria-labelledby="dna-top-title">
              <h2 id="dna-top-title">The games behind the numbers</h2>
              <p className="dna-subtitle">Your highest-rated games</p>
              {favorites.length > 0 ? (
                <ol className="dna-top-games" aria-label="Top-rated games">
                  {favorites.map((entry) => (
                    <GameStatusCard key={entry.id} entry={entry} />
                  ))}
                </ol>
              ) : (
                <p className="dna-note">Rate a few games to see your favorites here.</p>
              )}
            </section>
          </>
        )}

        {isSample && (
          <p className="dna-note">Calculated from the sample collection, including any changes you’ve made to it.</p>
        )}
      </div>
    </main>
  )
}
