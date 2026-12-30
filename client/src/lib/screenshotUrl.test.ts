import { describe, it, expect } from 'vitest'
import { screenshotUrl } from './screenshotUrl'

const sent = 'https://images.igdb.com/igdb/image/upload/t_screenshot_big/sc166fv.jpg'

describe('screenshotUrl', () => {
  it('swaps in the size asked for', () => {
    expect(screenshotUrl(sent, 't_screenshot_med')).toBe(
      'https://images.igdb.com/igdb/image/upload/t_screenshot_med/sc166fv.jpg',
    )
    expect(screenshotUrl(sent, 't_1080p')).toBe('https://images.igdb.com/igdb/image/upload/t_1080p/sc166fv.jpg')
  })

  it('leaves any other address alone', () => {
    expect(screenshotUrl('https://example.com/shot.jpg', 't_1080p')).toBe('https://example.com/shot.jpg')
  })
})
