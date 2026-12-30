import { describe, it, expect } from 'vitest'
import {
  addGame,
  editEntry,
  isValidRating,
  normalizeNotes,
  removeEntry,
  updateRating,
  updateStatus,
} from './updateCollection'
import { makeGame, testCollection } from '../test/fixtures'

const find = (entries: typeof testCollection, id: string) => entries.find((entry) => entry.id === id)

describe('updateRating', () => {
  it('changes the rating of the matching entry only', () => {
    const result = updateRating(testCollection, 'entry-2', 7)

    expect(find(result, 'entry-2')?.rating).toBe(7)
    expect(find(result, 'entry-1')?.rating).toBe(8)
  })

  it('can clear a rating with null', () => {
    const result = updateRating(testCollection, 'entry-1', null)
    expect(find(result, 'entry-1')?.rating).toBeNull()
  })

  it('does not modify the original array or entry', () => {
    const originalEntry = find(testCollection, 'entry-1')
    const result = updateRating(testCollection, 'entry-1', 3)

    expect(result).not.toBe(testCollection)
    expect(originalEntry?.rating).toBe(8)
    expect(find(result, 'entry-1')).not.toBe(originalEntry)
  })

  it('keeps the same object for entries that did not change', () => {
    const result = updateRating(testCollection, 'entry-1', 3)
    expect(find(result, 'entry-2')).toBe(find(testCollection, 'entry-2'))
  })

  it('rejects ratings outside 1 to 10', () => {
    expect(() => updateRating(testCollection, 'entry-1', 0)).toThrow(RangeError)
    expect(() => updateRating(testCollection, 'entry-1', 11)).toThrow(RangeError)
    expect(() => updateRating(testCollection, 'entry-1', 7.5)).toThrow(RangeError)
  })
})

describe('updateStatus', () => {
  it('changes the status of the matching entry only', () => {
    const result = updateStatus(testCollection, 'entry-2', 'playing')

    expect(find(result, 'entry-2')?.status).toBe('playing')
    expect(find(result, 'entry-3')?.status).toBe('completed')
    expect(find(testCollection, 'entry-2')?.status).toBe('backlog')
  })

  it('returns the entries unchanged in content when the id does not exist', () => {
    const result = updateStatus(testCollection, 'missing', 'dropped')
    expect(result).toEqual(testCollection)
  })
})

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
  it('changes status, rating, and notes of the matching entry only, with the notes trimmed', () => {
    const [first, second] = testCollection
    const result = editEntry(testCollection, first.id, { status: 'retired', rating: 6, notes: '  Still fun.  ' })

    expect(result[0]).toMatchObject({ id: first.id, status: 'retired', rating: 6, notes: 'Still fun.' })
    expect(result[1]).toBe(second)
  })

  it('does not modify the original array or entry', () => {
    const before = structuredClone(testCollection)
    editEntry(testCollection, testCollection[0].id, { status: 'dropped', rating: null, notes: null })

    expect(testCollection).toEqual(before)
  })

  it('rejects ratings outside 1 to 10', () => {
    expect(() => editEntry(testCollection, testCollection[0].id, { status: 'playing', rating: 11, notes: null })).toThrow(
      RangeError,
    )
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
    const game = makeGame({ igdbId: 1, title: 'Celeste' })
    const result = addGame(testCollection, game, details)

    expect(result).toHaveLength(5)
    expect(find(result, 'new')).toEqual({ ...details, game, status: 'backlog', rating: null, notes: null })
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
