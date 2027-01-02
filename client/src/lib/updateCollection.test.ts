import { describe, it, expect } from 'vitest'
import {
  addGame,
  defaultPlayedOn,
  editEntry,
  isValidRating,
  normalizeNotes,
  removeEntry,
} from './updateCollection'
import { makeEntry, makeGame, testCollection } from '../test/fixtures'

const find = (entries: typeof testCollection, id: string) => entries.find((entry) => entry.id === id)

describe('normalizeNotes', () => {
  it('trims spaces from both ends', () => {
    expect(normalizeNotes('  Great story.  ')).toBe('Great story.')
  })

  it('turns empty or space-only notes into null', () => {
    expect(normalizeNotes('')).toBeNull()
    expect(normalizeNotes('   \n  ')).toBeNull()
    expect(normalizeNotes(null)).toBeNull()
  })
})

describe('editEntry', () => {
  it('changes status, rating, notes and platforms of the matching entry only, with the notes trimmed', () => {
    const [first, second] = testCollection
    const playedOn = [first.game.platforms[0]]
    const result = editEntry(testCollection, first.id, { status: 'retired', rating: 6, notes: '  Still fun.  ', playedOn })

    expect(result[0]).toMatchObject({ id: first.id, status: 'retired', rating: 6, notes: 'Still fun.', playedOn })
    expect(result[1]).toBe(second)
  })

  it('keeps each platform once, sorted, as the server does', () => {
    const entry = makeEntry({ id: 'e', game: { platforms: ['Switch', 'PC'] } })
    const [result] = editEntry([entry], 'e', { status: 'playing', rating: null, notes: null, playedOn: ['Switch', 'PC', 'Switch'] })
    expect(result.playedOn).toEqual(['PC', 'Switch'])
  })

  it('does not modify the original array or entry', () => {
    const before = structuredClone(testCollection)
    editEntry(testCollection, testCollection[0].id, { status: 'dropped', rating: null, notes: null, playedOn: [] })

    expect(testCollection).toEqual(before)
  })

  it('rejects ratings outside 1 to 10', () => {
    const edits = { status: 'playing' as const, rating: 11, notes: null, playedOn: [] }
    expect(() => editEntry(testCollection, testCollection[0].id, edits)).toThrow(RangeError)
  })

  it('rejects a platform the game isn’t on', () => {
    const edits = { status: 'playing' as const, rating: null, notes: null, playedOn: ['PS5', 'Dreamcast'] }
    expect(() => editEntry(testCollection, testCollection[0].id, edits)).toThrow(RangeError)
  })
})

// testCollection plays two games on Switch and one on PS5.
describe('defaultPlayedOn', () => {
  it('picks the platform you play the most games on, of the ones the game is on', () => {
    expect(defaultPlayedOn(testCollection, makeGame({ platforms: ['PC', 'PS5', 'Switch'] }))).toEqual(['Switch'])
    expect(defaultPlayedOn(testCollection, makeGame({ platforms: ['PC', 'PS5'] }))).toEqual(['PS5'])
  })

  it('breaks a tie alphabetically', () => {
    const collection = [makeEntry({ id: 'a', playedOn: ['Switch'] }), makeEntry({ id: 'b', playedOn: ['PS5'] })]
    expect(defaultPlayedOn(collection, makeGame({ platforms: ['Switch', 'PS5'] }))).toEqual(['PS5'])
  })

  it('falls back to the game’s only platform, and otherwise picks none', () => {
    expect(defaultPlayedOn(testCollection, makeGame({ platforms: ['Xbox'] }))).toEqual(['Xbox'])
    expect(defaultPlayedOn(testCollection, makeGame({ platforms: ['Xbox', 'PC'] }))).toEqual([])
    expect(defaultPlayedOn([], makeGame({ platforms: [] }))).toEqual([])
  })
})

describe('isValidRating', () => {
  it('accepts null and whole numbers from 1 to 10', () => {
    expect(isValidRating(null)).toBe(true)
    expect(isValidRating(1)).toBe(true)
    expect(isValidRating(10)).toBe(true)
    expect(isValidRating(0)).toBe(false)
    expect(isValidRating(5.5)).toBe(false)
  })
})

describe('addGame', () => {
  const details = { id: 'new', addedAt: '2026-12-20T10:00:00.000Z' }

  it('adds the game as an unrated Backlog entry on your default platform, without changing the original array', () => {
    const game = makeGame({ igdbId: 1, title: 'Celeste', platforms: ['PC', 'Switch'] })
    const result = addGame(testCollection, game, details)

    expect(result).toHaveLength(5)
    expect(find(result, 'new')).toEqual({ ...details, game, status: 'backlog', rating: null, notes: null, playedOn: ['Switch'] })
    expect(testCollection).toHaveLength(4)
  })

  it('does not add a game that is already in the collection', () => {
    expect(addGame(testCollection, testCollection[0].game, details)).toBe(testCollection)
  })
})

describe('removeEntry', () => {
  it('leaves out only that entry, keeping the order', () => {
    const [first, second, third] = testCollection
    expect(removeEntry([first, second, third], second.id)).toEqual([first, third])
  })

  it('returns a new array and leaves the original alone', () => {
    const before = [...testCollection]
    const after = removeEntry(testCollection, testCollection[0].id)

    expect(after).not.toBe(testCollection)
    expect(testCollection).toEqual(before)
  })

  it('changes nothing for an id that isn’t there', () => {
    expect(removeEntry(testCollection, 'no-such-id')).toEqual(testCollection)
  })
})
