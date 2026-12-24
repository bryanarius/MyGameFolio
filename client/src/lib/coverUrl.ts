// IGDB serves each image at several sizes, named in its URL. Covers are saved as
// t_cover_big (264×352): sharp at a card's width on an ordinary screen, but
// blurry on a high-density one (a phone, or a Mac's Retina display), which has
// two device pixels for every CSS pixel. t_cover_big_2x is the same picture
// at twice the size. Returns null for any URL that isn't an IGDB cover.
const IGDB_COVER_SIZE = '/t_cover_big/'

export function coverUrl2x(url: string): string | null {
  return url.includes(IGDB_COVER_SIZE) ? url.replace(IGDB_COVER_SIZE, '/t_cover_big_2x/') : null
}
