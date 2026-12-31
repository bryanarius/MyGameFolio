// The filters and sorts Discover offers. The client sends the short names on the
// left (?genre=horror&platform=ps5,pc&sort=newest); only this file knows what
// they mean in IGDB. Because a request can only pick from these lists, nothing a
// visitor types ever reaches the IGDB query text.

// IGDB files some of what players call genres under "themes" instead: Action and
// Horror are themes (ids 1 and 19), Shooter and RPG are genres. Each filter says
// which field to look in. Ids checked against IGDB's /genres and /themes lists.
export const GENRE_FILTERS = {
  action: { label: 'Action', field: 'themes', id: 1 },
  adventure: { label: 'Adventure', field: 'genres', id: 31 },
  rpg: { label: 'RPG', field: 'genres', id: 12 },
  shooter: { label: 'Shooter', field: 'genres', id: 5 },
  horror: { label: 'Horror', field: 'themes', id: 19 },
  strategy: { label: 'Strategy', field: 'genres', id: 15 },
  platform: { label: 'Platformer', field: 'genres', id: 8 },
  indie: { label: 'Indie', field: 'genres', id: 32 },
} as const

// Ids from IGDB's /platforms list.
export const PLATFORM_FILTERS = {
  ps5: { label: 'PlayStation 5', id: 167 },
  xbox: { label: 'Xbox Series X|S', id: 169 },
  'switch-2': { label: 'Nintendo Switch 2', id: 508 },
  switch: { label: 'Nintendo Switch', id: 130 },
  pc: { label: 'PC', id: 6 },
} as const

// trending: the most-rated games out in the past year (the landing page's list,
// but paged). relevance: the best match for the search text.
export const SORTS = ['relevance', 'trending', 'popular', 'newest', 'rated'] as const

// keyof typeof turns the objects' keys into types: GenreFilter is
// 'action' | 'adventure' | ..., so a typo is a compile error.
export type GenreFilter = keyof typeof GENRE_FILTERS
export type PlatformFilter = keyof typeof PLATFORM_FILTERS
export type SortOption = (typeof SORTS)[number]

export interface SearchOptions {
  /** The search text, or '' to browse every game that matches the filters. */
  query: string
  genre: GenreFilter | null
  /** Games on any of these. Empty means any platform. */
  platforms: PlatformFilter[]
  sort: SortOption
}

// Browsing has no search text, so no query.
export type BrowseOptions = Omit<SearchOptions, 'query'>

export const isGenreFilter = (value: string): value is GenreFilter => Object.hasOwn(GENRE_FILTERS, value)
export const isPlatformFilter = (value: string): value is PlatformFilter => Object.hasOwn(PLATFORM_FILTERS, value)
export const isSortOption = (value: string): value is SortOption => (SORTS as readonly string[]).includes(value)
