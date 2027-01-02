import { describe, it, expect } from 'vitest'
import { makeEntry } from '../test/fixtures'
import { tasteSummary } from './tasteSummary'

const game = (igdbId: number, genres: string[], platforms: string[]) => ({ igdbId, title: `Game ${igdbId}`, genres, platforms })
// An entry played on the given platform (null for none chosen yet). Every game
// is also on PC, so the tests show PC isn't counted unless it's the choice.
const played = (id: string, rating: number | null, genres: string[], platform: string | null) =>
  makeEntry({ id, rating, playedOn: platform ? [platform] : [], game: game(id.charCodeAt(0), genres, platform ? [platform, 'PC'] : ['PC']) })

describe('tasteSummary', () => {
  it('names the top genre and platform, and the average rating', () => {
    const entries = [
      played('a', 8, ['Action', 'Shooter'], 'PS5'),
      played('b', 7, ['Action'], 'PS5'),
    ]
    expect(tasteSummary(entries)).toBe('You mostly play action games on PS5, and you rate them 7.5 out of 10 on average.')
  })

  it('names two genres when they tie, and keeps abbreviations in capitals', () => {
    const entries = [
      played('a', 8, ['Adventure', 'RPG'], 'Switch'),
      played('b', 8, ['RPG', 'Adventure'], 'Switch'),
    ]
    // Ties are alphabetical, as in the bars. A whole-number average has no ".0".
    expect(tasteSummary(entries)).toBe('You mostly play adventure and RPG games on Switch, and you rate them 8 out of 10 on average.')
  })

  it('names at most two, even when more tie', () => {
    const entries = [
      played('a', null, ['Puzzle', 'Horror', 'Indie'], 'Switch'),
      played('b', null, ['Puzzle', 'Horror', 'Indie'], 'PS5'),
      played('c', null, ['Puzzle', 'Horror', 'Indie'], 'PC'),
    ]
    expect(tasteSummary(entries)).toBe('You mostly play horror and indie games on PC and PS5.')
  })

  it('names the chosen platform, not every platform the games are on', () => {
    // Both games are also on PC (see played), but they're played on Switch.
    const entries = [played('a', 9, ['Platformer'], 'Switch'), played('b', 7, ['Platformer'], 'Switch')]
    expect(tasteSummary(entries)).toBe('You mostly play platformer games on Switch, and you rate them 8 out of 10 on average.')
  })

  it('leaves out the platform when none is chosen', () => {
    const entries = [played('a', null, ['Puzzle'], null), played('b', null, ['Puzzle'], null)]
    expect(tasteSummary(entries)).toBe('You mostly play puzzle games.')
  })

  it('leaves out the rating when nothing is rated, and the genres and platforms when there are none', () => {
    const entries = [
      makeEntry({ id: 'a', rating: null, game: game(1, [], []) }),
      makeEntry({ id: 'b', rating: null, game: game(2, [], []) }),
    ]
    expect(tasteSummary(entries)).toBe('You play a mix of games.')
  })

  it('says one game isn’t a pattern yet', () => {
    const entries = [makeEntry({ id: 'a', rating: 9, game: { igdbId: 1, title: 'Celeste' } })]
    expect(tasteSummary(entries)).toBe('So far you’ve tracked one game, Celeste. Add a few more to see your patterns.')
  })

  it('returns null for an empty collection', () => {
    expect(tasteSummary([])).toBeNull()
  })
})
