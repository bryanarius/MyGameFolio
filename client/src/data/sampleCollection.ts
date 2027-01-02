import type { CollectionEntry } from '../types/collection'

// Sample collection for M1–M2, before the real data comes from the server in M3.
// It matches the My Collection mockup, with two games in most statuses; Marvel
// Rivals, a hero shooter with no ending, is the Retired one.
// The IDs and covers are real ones from IGDB, so Discover can tell which games are
// already in the collection.

const cover = (imageId: string) => `https://images.igdb.com/igdb/image/upload/t_cover_big/${imageId}.jpg`

export const sampleCollection: CollectionEntry[] = [
  {
    id: 'entry-1',
    game: {
      igdbId: 347668,
      title: 'Resident Evil Requiem',
      coverUrl: cover('cobmj0'),
      releaseYear: 2026,
      genres: ['Horror', 'Action'],
      platforms: ['PS5', 'Xbox Series X|S', 'PC'],
    },
    status: 'playing',
    rating: 8,
    notes: 'The atmosphere and story have been great so far.',
    playedOn: ['PS5'],
    addedAt: '2026-12-10',
  },
  {
    id: 'entry-2',
    game: {
      igdbId: 134612,
      title: 'Pragmata',
      coverUrl: cover('cobxnx'),
      releaseYear: 2026,
      genres: ['Adventure', 'Shooter'],
      platforms: ['PS5', 'Xbox Series X|S', 'PC'],
    },
    status: 'backlog',
    rating: null,
    notes: null,
    playedOn: ['PS5'],
    addedAt: '2026-12-08',
  },
  {
    id: 'entry-3',
    game: {
      igdbId: 1905,
      title: 'Fortnite',
      coverUrl: cover('codvcy'),
      releaseYear: 2017,
      genres: ['Shooter'],
      platforms: ['PS5', 'Xbox Series X|S', 'Switch', 'PC'],
    },
    status: 'playing',
    rating: 7,
    notes: null,
    playedOn: ['Switch'],
    addedAt: '2026-11-30',
  },
  {
    id: 'entry-4',
    game: {
      igdbId: 294041,
      title: 'Marvel Rivals',
      coverUrl: cover('codxci'),
      releaseYear: 2024,
      genres: ['Shooter', 'Action'],
      platforms: ['PS5', 'Xbox Series X|S', 'PC'],
    },
    status: 'retired',
    rating: 9,
    notes: null,
    playedOn: ['PC'],
    addedAt: '2026-11-21',
  },
  {
    id: 'entry-5',
    game: {
      igdbId: 141114,
      title: '007 First Light',
      coverUrl: cover('coaoiz'),
      releaseYear: 2026,
      genres: ['Action', 'Adventure'],
      platforms: ['PS5', 'Xbox Series X|S', 'PC'],
    },
    status: 'dropped',
    rating: 5,
    notes: null,
    playedOn: ['PS5'],
    addedAt: '2026-11-15',
  },
  {
    id: 'entry-6',
    game: {
      igdbId: 52189,
      title: 'Grand Theft Auto VI',
      coverUrl: cover('cocv1v'),
      releaseYear: 2026,
      genres: ['Action', 'Adventure'],
      platforms: ['PS5', 'Xbox Series X|S'],
    },
    status: 'dropped',
    rating: 6,
    notes: null,
    playedOn: ['Xbox Series X|S'],
    addedAt: '2026-11-02',
  },
  {
    id: 'entry-7',
    game: {
      igdbId: 1029,
      title: 'The Legend of Zelda: Ocarina of Time',
      coverUrl: cover('co3nnx'),
      releaseYear: 1998,
      genres: ['Adventure', 'RPG'],
      platforms: ['Switch'],
    },
    status: 'completed',
    rating: 10,
    notes: null,
    playedOn: ['Switch'],
    addedAt: '2026-10-20',
  },
  {
    id: 'entry-8',
    game: {
      igdbId: 168667,
      title: 'Marvel’s Wolverine',
      coverUrl: cover('cob5mk'),
      releaseYear: 2026,
      genres: ['Action', 'Adventure'],
      platforms: ['PS5'],
    },
    status: 'backlog',
    rating: null,
    notes: null,
    playedOn: ['PS5'],
    addedAt: '2026-10-05',
  },
]
