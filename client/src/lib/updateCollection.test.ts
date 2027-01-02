import { describe, it, expect } from 'vitest'
import {
  addGame,
  editEntry,
  isValidRating,
  normalizeNotes,
  removeEntry,
} from './updateCollection'
import { makeGame, testCollection } from '../test/fixtures'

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
  it('changes status, rating, notes and platform of the matching entry only, with the notes trimmed', () => {
    const [first, second] = testCollection
    const platform = first.game.platforms[0]
    const result = editEntry(testCollection, first.id, { status: 'retired', rating: 6, notes: '  Still fun.  ', platform })

    expect(result[0]).toMatchObject({ id: first.id, status: 'retired', rating: 6, notes: 'Still fun.', platform })
    expect(result[1]).toBe(second)
  })

  it('does not modify the original array or entry', () => {
    const before = structuredClone(testCollection)
    editEntry(testCollection, testCollection[0].id, { status: 'dropped', rating: null, notes: null, platform: null })

    expect(testCollection).toEqual(before)
  })

  it('rejects ratings outside 1 to 10', () => {
    const edits = { status: 'playing', rating: 11, notes: null, platform: null } as const
    expect(() => editEntry(testCollection, testCollection[0].id, edits)).toThrow(RangeError)
  })

  it('rejects a platform the game isn’t on', () => {
    const edits = { status: 'playing', rating: null, notes: null, platform: 'Dreamcast' } as const
    expect(() => editEntry(testCollection, testCollection[0].id, edits)).toThrow(RangeError)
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

  it('adds the game as an unrated Backlog entry, without changing the original array', () => {
    const game = makeGame({ igdbId: 1, title: 'Celeste', platforms: ['PC', 'Switch'] })
    const result = addGame(testCollection, game, details)

    expect(result).toHaveLength(5)
    // On two platforms, so none is chosen yet.
    expect(find(result, 'new')).toEqual({ ...details, game, status: 'backlog', rating: null, notes: null, platform: null })
    expect(testCollection).toHaveLength(4)
  })

  it('chooses the platform for a game that is only on one', () => {
    const game = makeGame({ igdbId: 1, platforms: ['Switch'] })
    expect(find(addGame(testCollection, game, details), 'new')?.platform).toBe('Switch')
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
