import { describe, it, expect } from 'vitest'
import { makeEntry } from '../test/fixtures'
import { tasteSummary } from './tasteSummary'

const game = (igdbId: number, genres: string[], platforms: string[]) => ({ igdbId, title: `Game ${igdbId}`, genres, platforms })

describe('tasteSummary', () => {
  it('names the top genre and platform, and the average rating', () => {
    const entries = [
      makeEntry({ id: 'a', rating: 8, game: game(1, ['Action', 'Shooter'], ['PS5']) }),
      makeEntry({ id: 'b', rating: 7, game: game(2, ['Action'], ['PS5', 'PC']) }),
    ]
    expect(tasteSummary(entries)).toBe('You mostly play action games on PS5, and you rate them 7.5 out of 10 on average.')
  })

  it('names two genres when they tie, and keeps abbreviations in capitals', () => {
    const entries = [
      makeEntry({ id: 'a', rating: 8, game: game(1, ['Adventure', 'RPG'], ['Switch']) }),
      makeEntry({ id: 'b', rating: 8, game: game(2, ['RPG', 'Adventure'], ['Switch']) }),
    ]
    // Ties are alphabetical, as in the bars. A whole-number average has no ".0".
    expect(tasteSummary(entries)).toBe('You mostly play adventure and RPG games on Switch, and you rate them 8 out of 10 on average.')
  })

  it('names at most two, even when more tie', () => {
    const entries = [
      makeEntry({ id: 'a', rating: null, game: game(1, ['Puzzle', 'Horror', 'Indie'], ['PC', 'PS5', 'Switch']) }),
      makeEntry({ id: 'b', rating: null, game: game(2, ['Puzzle', 'Horror', 'Indie'], ['PC', 'PS5', 'Switch']) }),
    ]
    expect(tasteSummary(entries)).toBe('You mostly play horror and indie games on PC and PS5.')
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
