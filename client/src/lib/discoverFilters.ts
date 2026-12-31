// What Discover can filter and sort by. The values must match the server's lists
// (server/src/games/filters.ts), which turn them into IGDB ids and reject
// anything else.
export const GENRE_OPTIONS = [
  { value: 'action', label: 'Action' },
  { value: 'adventure', label: 'Adventure' },
  { value: 'rpg', label: 'RPG' },
  { value: 'shooter', label: 'Shooter' },
  { value: 'horror', label: 'Horror' },
  { value: 'strategy', label: 'Strategy' },
  { value: 'platform', label: 'Platformer' },
  { value: 'indie', label: 'Indie' },
] as const

export const PLATFORM_OPTIONS = [
  { value: 'ps5', label: 'PlayStation 5' },
  { value: 'xbox', label: 'Xbox Series X|S' },
  { value: 'switch-2', label: 'Nintendo Switch 2' },
  { value: 'switch', label: 'Nintendo Switch' },
  { value: 'pc', label: 'PC' },
] as const

export const SORT_OPTIONS = [
  { value: 'relevance', label: 'Best match' },
  { value: 'popular', label: 'Most popular' },
  { value: 'newest', label: 'Newest' },
  { value: 'rated', label: 'Highest rated' },
] as const

// (typeof LIST)[number]['value'] is the union of the values: 'action' | 'adventure' | …
export type Genre = (typeof GENRE_OPTIONS)[number]['value']
export type Platform = (typeof PLATFORM_OPTIONS)[number]['value']
export type Sort = (typeof SORT_OPTIONS)[number]['value']

export interface DiscoverFilters {
  genre: Genre | null
  /** Games on any of these; empty means any platform. */
  platforms: Platform[]
  sort: Sort
}

export const NO_FILTERS: DiscoverFilters = { genre: null, platforms: [], sort: 'relevance' }

// Any choice that changes the list. With one of these, the page browses even
// with nothing typed.
export const hasDiscoverFilters = ({ genre, platforms, sort }: DiscoverFilters) =>
  genre !== null || platforms.length > 0 || sort !== 'relevance'

export const isSort = (value: string): value is Sort => SORT_OPTIONS.some((option) => option.value === value)
