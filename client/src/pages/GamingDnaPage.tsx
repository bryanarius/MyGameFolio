import { BarList } from '../components/BarList'
import { CoverLink, TitleLink } from '../components/GameLinks'
import { StatTiles } from '../components/StatTiles'
import { usePageTitle } from '../hooks/usePageTitle'
import {
  averageRating,
  completionRate,
  countByGenre,
  countByPlatform,
  countByStatus,
  topRated,
} from '../lib/collectionStats'
import type { CollectionEntry } from '../types/collection'
import './GamingDnaPage.css'

const formatPercent = (share: number) => `${Math.round(share * 100)}%`
const formatGames = (count: number) => `${count} ${count === 1 ? 'game' : 'games'}`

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

  return (
    <main className="page">
      <p className="breadcrumb">Your space / Player insights</p>
      <h1>Your Gaming DNA</h1>
      <p className="page-description">
        Discover the genres, platforms, and experiences that shape your gaming identity.
      </p>

      {total === 0 ? (
        <div className="empty-state dna-empty">
          <p>Add games to see your stats.</p>
        </div>
      ) : (
        <>
          <StatTiles
            stats={[
              { label: 'Games tracked', value: total },
              { label: 'Completed', value: countByStatus(collection).completed },
              { label: 'Completion rate', value: completion === null ? '—' : formatPercent(completion) },
              { label: 'Average rating', value: average === null ? '—' : average.toFixed(1) },
            ]}
          />

          <div className="dna-panels">
            <section className="panel">
              <h2>Favorite genres</h2>
              <p>Share of your games that include each genre</p>
              <BarList
                label="Favorite genres"
                items={countByGenre(collection)}
                total={total}
                formatValue={(count) => formatPercent(count / total)}
              />
              <p className="panel-note">A game can have several genres, so these can add up to more than 100%.</p>
            </section>

            <section className="panel">
              <h2>Your platforms</h2>
              <p>Games in your library, by system</p>
              <BarList
                label="Your platforms"
                items={countByPlatform(collection)}
                total={total}
                formatValue={formatGames}
              />
              <p className="panel-note">A game can appear on multiple platforms.</p>
            </section>
          </div>

          <section className="panel">
            <h2>The games behind the numbers</h2>
            <p>Your highest-rated games</p>
            {favorites.length > 0 ? (
              <ol className="top-games" aria-label="Top-rated games">
                {favorites.map(({ id, game, rating }) => (
                  <li key={id} className="top-game game-card">
                    <CoverLink game={game} />
                    <div>
                      <h3>
                        <TitleLink game={game} />
                      </h3>
                      <p className="top-game-rating">{rating}/10</p>
                      <p className="top-game-genres">{game.genres.join(', ')}</p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="panel-note">Rate a few games to see your favorites here.</p>
            )}
          </section>
        </>
      )}

      {isSample && (
        <p className="sample-note">Calculated from the sample collection, including any changes you’ve made to it.</p>
      )}
    </main>
  )
}
