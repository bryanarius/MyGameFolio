import { describe, it, expect } from 'vitest'
import { addGame, removeEntry, updateRating, updateStatus, isValidRating } from './updateCollection'
import { sampleCollection } from '../data/sampleCollection'

const find = (entries: typeof sampleCollection, id: string) => entries.find((entry) => entry.id === id)

describe('updateRating', () => {
  it('changes the rating of the matching entry only', () => {
    const result = updateRating(sampleCollection, 'entry-2', 7)

    expect(find(result, 'entry-2')?.rating).toBe(7)
    expect(find(result, 'entry-1')?.rating).toBe(8)
  })

  it('can clear a rating with null', () => {
    const result = updateRating(sampleCollection, 'entry-1', null)
    expect(find(result, 'entry-1')?.rating).toBeNull()
  })

  it('does not modify the original array or entry', () => {
    const originalEntry = find(sampleCollection, 'entry-1')
    const result = updateRating(sampleCollection, 'entry-1', 3)

    expect(result).not.toBe(sampleCollection)
    expect(originalEntry?.rating).toBe(8)
    expect(find(result, 'entry-1')).not.toBe(originalEntry)
  })

  it('keeps the same object for entries that did not change', () => {
    const result = updateRating(sampleCollection, 'entry-1', 3)
    expect(find(result, 'entry-2')).toBe(find(sampleCollection, 'entry-2'))
  })

  it('rejects ratings outside 1 to 10', () => {
    expect(() => updateRating(sampleCollection, 'entry-1', 0)).toThrow(RangeError)
    expect(() => updateRating(sampleCollection, 'entry-1', 11)).toThrow(RangeError)
    expect(() => updateRating(sampleCollection, 'entry-1', 7.5)).toThrow(RangeError)
  })
})

describe('updateStatus', () => {
  it('changes the status of the matching entry only', () => {
    const result = updateStatus(sampleCollection, 'entry-2', 'playing')

    expect(find(result, 'entry-2')?.status).toBe('playing')
    expect(find(result, 'entry-3')?.status).toBe('playing')
    expect(find(sampleCollection, 'entry-2')?.status).toBe('backlog')
  })

  it('returns the entries unchanged in content when the id does not exist', () => {
    const result = updateStatus(sampleCollection, 'missing', 'dropped')
    expect(result).toEqual(sampleCollection)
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
    const game = { ...sampleCollection[0].game, igdbId: 1, title: 'Celeste' }
    const result = addGame(sampleCollection, game, details)

    expect(result).toHaveLength(9)
    expect(find(result, 'new')).toEqual({ ...details, game, status: 'backlog', rating: null, notes: null })
    expect(sampleCollection).toHaveLength(8)
  })

  it('does not add a game that is already in the collection', () => {
    expect(addGame(sampleCollection, sampleCollection[0].game, details)).toBe(sampleCollection)
  })
})

describe('removeEntry', () => {
  it('leaves out only that entry, keeping the order', () => {
    const [first, second, third] = sampleCollection
    expect(removeEntry([first, second, third], second.id)).toEqual([first, third])
  })

  it('returns a new array and leaves the original alone', () => {
    const before = [...sampleCollection]
    const after = removeEntry(sampleCollection, sampleCollection[0].id)

    expect(after).not.toBe(sampleCollection)
    expect(sampleCollection).toEqual(before)
  })

  it('changes nothing for an id that isn’t there', () => {
    expect(removeEntry(sampleCollection, 'no-such-id')).toEqual(sampleCollection)
  })
})
