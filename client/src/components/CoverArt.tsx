import type { Game } from '../types/collection'
import './CoverArt.css'

// Until IGDB covers arrive in M3, games without a coverUrl get a colored
// placeholder. The hue comes from the title, so each game keeps the same color.
function hueFromTitle(title: string): number {
  let hash = 0
  for (const char of title) {
    hash = (hash * 31 + char.charCodeAt(0)) % 360
  }
  return hash
}

// Takes the first letter or number of the first two words. \p{L} and \p{N}
// match letters and numbers in any language, so "Ōkami" and "ペルソナ5" work too.
function initials(title: string): string {
  const letters = title.split(/\s+/).flatMap((word) => word.match(/[\p{L}\p{N}]/u) ?? [])
  return letters.slice(0, 2).join('').toUpperCase() || '?'
}

interface CoverArtProps {
  game: Game
}

export function CoverArt({ game }: CoverArtProps) {
  if (game.coverUrl) {
    return <img className="cover" src={game.coverUrl} alt={`${game.title} cover art`} />
  }

  const hue = hueFromTitle(game.title)
  return (
    <div
      className="cover cover-placeholder"
      style={{ background: `linear-gradient(160deg, hsl(${hue} 55% 42%), hsl(${(hue + 40) % 360} 60% 18%))` }}
      aria-hidden="true"
    >
      {initials(game.title)}
    </div>
  )
}
