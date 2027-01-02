import { wallFallback } from '../data/wallFallback'
import type { TrendingState } from '../hooks/useTrending'
import type { Game } from '../types/collection'

// Spots on the wall: four columns of five (see AuthLayout).
export const WALL_SIZE = 20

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

const fallbackCovers = wallFallback.map(({ coverUrl }) => coverUrl)

// Which covers the sign-in wall shows, each game once: the trending games'
// once they arrive, or a saved list of 20 (wallFallback) if they can't be
// loaded or come back with too few covers, so the wall is always full. Null while loading: the tiles wait empty rather than
// showing the sample covers and then swapping them out.
export function wallCovers(trending: TrendingState): string[] | null {
  if (trending.status === 'loading') return null
  if (trending.status === 'success') {
    const covers = uniqueCovers(trending.games)
    // Enough to fill the wall, or the stand-in: a wall with empty spots looks broken.
    if (covers.length >= WALL_SIZE) return covers
  }
  return fallbackCovers
}
