// What Discover can filter and sort by. The values must match the server's lists
// (server/src/games/filters.ts), which turn them into IGDB ids and reject
// anything else.
export const GENRE_OPTIONS = [
  { value: 'action', label: 'Action' },
  { value: 'adventure', label: 'Adventure' },
  { value: 'rpg', label: 'RPG' },
  { value: 'shooter', label: 'Shooter' },
  { value: 'fighting', label: 'Fighting' },
  { value: 'racing', label: 'Racing' },
  { value: 'sports', label: 'Sports' },
  { value: 'horror', label: 'Horror' },
  { value: 'platform', label: 'Platformer' },
  { value: 'puzzle', label: 'Puzzle' },
  { value: 'strategy', label: 'Strategy' },
  { value: 'simulation', label: 'Simulation' },
  { value: 'survival', label: 'Survival' },
  { value: 'open-world', label: 'Open world' },
  { value: 'hack-and-slash', label: 'Hack and slash' },
  { value: 'stealth', label: 'Stealth' },
  { value: 'sci-fi', label: 'Sci-fi' },
  { value: 'fantasy', label: 'Fantasy' },
  { value: 'arcade', label: 'Arcade' },
  { value: 'music', label: 'Music' },
  { value: 'card-and-board', label: 'Card and board' },
  { value: 'visual-novel', label: 'Visual novel' },
  { value: 'indie', label: 'Indie' },
] as const

// How many genres show before "Show all genres": the most-browsed ones, first
// in the list above.
export const SHOWN_GENRES = 8

export const PLATFORM_OPTIONS = [
  { value: 'ps5', label: 'PlayStation 5' },
  { value: 'xbox', label: 'Xbox Series X|S' },
  { value: 'switch-2', label: 'Nintendo Switch 2' },
  { value: 'switch', label: 'Nintendo Switch' },
  { value: 'pc', label: 'PC' },
] as const

export const SORT_OPTIONS = [
  { value: 'relevance', label: 'Best match' },
  { value: 'trending', label: 'Trending' },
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

// The sidebar's part of the filters. The sort is chosen separately, next to the
// search box, because its default depends on whether anything is typed.
export type FilterChoices = Pick<DiscoverFilters, 'genre' | 'platforms'>
export const NO_CHOICES: FilterChoices = { genre: null, platforms: [] }

// What the list is sorted by when the visitor hasn't picked a sort (null): the
// best match for the search text, or trending when there's no text. "Best match"
// means nothing without text, so it becomes trending too.
export function sortFor(chosen: Sort | null, hasText: boolean): Sort {
  if (hasText) return chosen ?? 'relevance'
  return chosen === null || chosen === 'relevance' ? 'trending' : chosen
}

// Any choice that changes the list. With one of these, the page browses even
// with nothing typed.
export const hasDiscoverFilters = ({ genre, platforms, sort }: DiscoverFilters) =>
  genre !== null || platforms.length > 0 || sort !== 'relevance'

export const isSort = (value: string): value is Sort => SORT_OPTIONS.some((option) => option.value === value)
