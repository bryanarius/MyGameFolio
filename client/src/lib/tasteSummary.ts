import type { CollectionEntry } from '../types/collection'
import { averageRating, countByGenre, countByPlatform, type CountedValue } from './collectionStats'

// The most common names in a count: every one tied for first place, at most
// two, so the sentence stays short. The counts arrive sorted (most first, ties
// alphabetical), so the first two tied names are always the same two.
function leaders(counts: CountedValue[]): string[] {
  if (counts.length === 0) return []
  return counts.filter(({ count }) => count === counts[0].count).slice(0, 2).map(({ name }) => name)
}

// Genres read as words in a sentence ("action games"), but a name in capitals
// is an abbreviation and stays as it is ("RPG games").
const asWord = (name: string) => (name === name.toUpperCase() ? name : name.toLowerCase())

// "action" or "action and adventure".
const joinWithAnd = (names: string[]) => names.join(' and ')

// The sentence at the top of Gaming DNA, built from the stats:
// "You mostly play action and adventure games on PS5, and you rate them 7.5
// out of 10 on average." Each part is left out when there's nothing to say
// (no genres, no platforms, nothing rated). Null for an empty collection.
export function tasteSummary(entries: CollectionEntry[]): string | null {
  if (entries.length === 0) return null
  // One game isn't a pattern yet.
  if (entries.length === 1) return `So far you’ve tracked one game, ${entries[0].game.title}. Add a few more to see your patterns.`

  const genres = leaders(countByGenre(entries)).map(asWord)
  const platforms = leaders(countByPlatform(entries))
  const average = averageRating(entries)

  let sentence = genres.length > 0 ? `You mostly play ${joinWithAnd(genres)} games` : 'You play a mix of games'
  if (platforms.length > 0) sentence += ` on ${joinWithAnd(platforms)}`
  // One decimal place, with no ".0" on a whole number, as in collectionSummary.
  if (average !== null) sentence += `, and you rate them ${Number(average.toFixed(1))} out of 10 on average`
  return `${sentence}.`
}
