import { describe, it, expect } from 'vitest'
import { coverUrl2x } from './coverUrl'

const base = 'https://images.igdb.com/igdb/image/upload'

describe('coverUrl2x', () => {
  it('swaps an IGDB cover for the same cover at twice the size', () => {
    expect(coverUrl2x(`${base}/t_cover_big/abc123.jpg`)).toBe(`${base}/t_cover_big_2x/abc123.jpg`)
  })

  it.each([
    ['an IGDB cover that is already double size', `${base}/t_cover_big_2x/abc123.jpg`],
    ['an IGDB image at another size', `${base}/t_thumb/abc123.jpg`],
    ['an image from another site', 'https://example.com/cover.jpg'],
  ])('returns null for %s', (_, url) => {
    expect(coverUrl2x(url)).toBeNull()
  })
})
