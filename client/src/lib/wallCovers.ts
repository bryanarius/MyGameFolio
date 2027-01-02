import { sampleCollection } from '../data/sampleCollection'
import type { TrendingState } from '../hooks/useTrending'
import type { Game } from '../types/collection'

// Each game's cover once: games without a cover are skipped, and so is a game
// that appears twice, so the wall never shows the same cover in two places.
function uniqueCovers(games: Game[]): string[] {
  const seen = new Set<number>()
  const covers: string[] = []
  for (const { igdbId, coverUrl } of games) {
    if (coverUrl === null || seen.has(igdbId)) continue
    seen.add(igdbId)
    covers.push(coverUrl)
  }
  return covers
}

const sampleCovers = uniqueCovers(sampleCollection.map(({ game }) => game))

// Which covers the sign-in wall shows, each game once: the trending games'
// once they arrive, or the sample collection's if they can't be loaded (or have
// no covers), so the wall is never bare. Null while loading: the tiles wait empty rather than
// showing the sample covers and then swapping them out.
export function wallCovers(trending: TrendingState): string[] | null {
  if (trending.status === 'loading') return null
  if (trending.status === 'success') {
    const covers = uniqueCovers(trending.games)
    if (covers.length > 0) return covers
  }
  return sampleCovers
}
