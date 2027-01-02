import type { CollectionEntry, Game } from '../types/collection'

// Made-up data for tests, kept apart from the sample collection that logged-out
// visitors see, so editing the demo can't break a test. Each builder fills in
// plain defaults; a test passes only the fields it cares about.

export function makeGame(overrides: Partial<Game> = {}): Game {
  return {
    igdbId: 1,
    title: 'Test Game',
    coverUrl: null,
    releaseYear: 2020,
    genres: ['Adventure'],
    platforms: ['PC'],
    ...overrides,
  }
}

// Everything in an entry can be overridden; for the game, only the fields given.
export type EntryOverrides = Partial<Omit<CollectionEntry, 'game'>> & { game?: Partial<Game> }

export function makeEntry({ game, ...overrides }: EntryOverrides = {}): CollectionEntry {
  return {
    id: 'entry-1',
    status: 'backlog',
    rating: null,
    notes: null,
    playedOn: [],
    addedAt: '2026-01-01',
    ...overrides,
    game: makeGame(game),
  }
}

// A small collection for tests that need several games. Four entries, one per
// status, each added on a different date (newest first: Cozy Farm, Sky Raiders,
// Dragon Saga, Night Run), with genres and platforms chosen so each filter
// matches something different:
//   Shooter: Sky Raiders, Night Run    RPG: Dragon Saga only
//   Switch: Cozy Farm, Dragon Saga     PS5: Sky Raiders, Night Run
// Played on (the player's choice, which Gaming DNA counts): Sky Raiders on
// PS5, Cozy Farm and Dragon Saga on Switch, Night Run not chosen yet.
export const testCollection: CollectionEntry[] = [
  makeEntry({
    id: 'entry-1',
    status: 'playing',
    rating: 8,
    playedOn: ['PS5'],
    addedAt: '2026-03-01',
    game: { igdbId: 101, title: 'Sky Raiders', genres: ['Shooter', 'Action'], platforms: ['PC', 'PS5'] },
  }),
  makeEntry({
    id: 'entry-2',
    status: 'backlog',
    rating: null,
    playedOn: ['Switch'],
    addedAt: '2026-04-01',
    game: { igdbId: 102, title: 'Cozy Farm', genres: ['Simulation'], platforms: ['Switch', 'PC'] },
  }),
  makeEntry({
    id: 'entry-3',
    status: 'completed',
    rating: 10,
    playedOn: ['Switch'],
    addedAt: '2026-02-01',
    game: { igdbId: 103, title: 'Dragon Saga', genres: ['RPG', 'Adventure'], platforms: ['Switch'] },
  }),
  makeEntry({
    id: 'entry-4',
    status: 'dropped',
    rating: 4,
    addedAt: '2026-01-01',
    game: { igdbId: 104, title: 'Night Run', genres: ['Shooter'], platforms: ['PS5'] },
  }),
]
