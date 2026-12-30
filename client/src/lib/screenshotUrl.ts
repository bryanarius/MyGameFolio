// The server sends screenshots at IGDB's t_screenshot_big size (889×500). IGDB
// serves every size from the same address with a different size name in it, so
// the grid can ask for a lighter one and the full-size view for a sharper one.
const SENT_SIZE = '/t_screenshot_big/'

export type ScreenshotSize = 't_screenshot_med' | 't_1080p'

export function screenshotUrl(url: string, size: ScreenshotSize): string {
  return url.replace(SENT_SIZE, `/${size}/`)
}
