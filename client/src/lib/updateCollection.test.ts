import { describe, it, expect } from 'vitest'
import { updateRating, updateStatus, isValidRating } from './updateCollection'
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
