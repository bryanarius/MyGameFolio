# Version 1 Data Model (M3)

The planned PostgreSQL schema for Version 1. It's a design, not a migration yet; column types may change when the tables are created in M3.

## Tables

### users

`id UUID PK`, `display_name VARCHAR(50) NOT NULL`, `email VARCHAR(255) UNIQUE NOT NULL`, `password_hash VARCHAR(255) NOT NULL`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`.

- `display_name` is what the header shows. It doesn't have to be unique; email is what identifies an account.
- Only the password hash is stored, never the password.

### games

`id UUID PK`, `igdb_id INTEGER UNIQUE NOT NULL`, `title TEXT NOT NULL`, `release_date DATE NULL`, `cover_url TEXT NULL`, `summary TEXT NULL`, `updated_at TIMESTAMPTZ`.

- A small cache of the IGDB fields the UI needs. A game is stored once, no matter how many users add it.
- New games are fetched from IGDB through the server and saved here when a user adds them.

### collection_entries

`id UUID PK`, `user_id UUID FK`, `game_id UUID FK`, `platform_id INTEGER FK NULL`, `status TEXT NOT NULL`, `rating SMALLINT NULL`, `notes TEXT NULL`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`.

- `UNIQUE (user_id, game_id)`: a user can't add the same game twice.
- `CHECK (status IN ('playing', 'completed', 'backlog', 'dropped'))`, defaulting to `'backlog'`.
- `CHECK (rating IS NULL OR rating BETWEEN 1 AND 10)`: unrated is allowed.
- Index on `user_id`, and optionally `(user_id, status)` for the status filter.
- `platform_id` is the platform the user played on, and can be empty. The server checks that the game is actually on that platform.
- `notes` supports the personal-notes stretch goal.

### genres / game_genres

`genres(id INTEGER PK, name TEXT)` and `game_genres(game_id UUID FK, genre_id INTEGER FK, PRIMARY KEY (game_id, genre_id))`. These power the genre filter and genre counts. Genre IDs come from IGDB.

### platforms / game_platforms

`platforms(id INTEGER PK, name TEXT, slug TEXT UNIQUE)` and `game_platforms(game_id UUID FK, platform_id INTEGER FK, PRIMARY KEY (game_id, platform_id))`. These power the platform filter and platform counts. Platform IDs come from IGDB.

## Relationships

- `users` 1 → many `collection_entries`
- `games` 1 → many `collection_entries`
- `games` many ↔ many `genres`, through `game_genres`
- `games` many ↔ many `platforms`, through `game_platforms`
- `platforms` 1 → many `collection_entries`, when a platform is recorded

## Not in Version 1

- Public reviews and review ratings
- A wishlist (Version 1 has four statuses)
- AI conversation, recommendation, or tool-call tables (Version 2)
- Stored statistics. Stats are calculated from `collection_entries` so they can't get out of sync.
