# Version 1 Data Model (M3)

The PostgreSQL schema for Version 1, created by the migrations in [server/migrations/](../../server/migrations/): `001` makes the tables, `002` adds `sessions`, and `003` adds the Retired status. The [ERD](mygamefolio-erd.svg) draws the same tables.

## Tables

### users

`id UUID PK`, `display_name VARCHAR(50) NOT NULL`, `email VARCHAR(255) NOT NULL`, `password_hash VARCHAR(255) NOT NULL`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`.

- `display_name` is what the header shows. It doesn't have to be unique; email is what identifies an account.
- Emails are unique without caring about capitals, through a unique index on `lower(email)`.
- Only the password hash is stored, never the password.

### sessions

`token_hash TEXT PK`, `user_id UUID FK → users ON DELETE CASCADE`, `expires_at TIMESTAMPTZ NOT NULL`, `created_at TIMESTAMPTZ`.

- One row per login. The browser's HttpOnly cookie holds a random token; this table holds only its SHA-256 hash, so someone who reads the database can't log in with what they find.
- Deleting an account deletes its sessions, which logs it out everywhere.
- An index on `user_id` makes "every session for this user" fast.
- Why sessions instead of JWTs is in [decisions.md](decisions.md).

### games

`id UUID PK`, `igdb_id INTEGER UNIQUE NOT NULL`, `title TEXT NOT NULL`, `release_date DATE NULL`, `cover_url TEXT NULL`, `summary TEXT NULL`, `updated_at TIMESTAMPTZ`.

- A small cache of the IGDB fields the UI needs. A game is stored once, no matter how many users add it.
- New games are fetched from IGDB through the server and saved here when a user adds them.

### collection_entries

`id UUID PK`, `user_id UUID FK`, `game_id UUID FK`, `platform_id INTEGER FK NULL`, `status TEXT NOT NULL`, `rating SMALLINT NULL`, `notes TEXT NULL`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`.

- `UNIQUE (user_id, game_id)`: a user can't add the same game twice.
- `CHECK (status IN ('playing', 'completed', 'backlog', 'dropped', 'retired'))`, defaulting to `'backlog'`. `'retired'` is for a game with no ending that you've stopped playing (added in migration 003).
- `CHECK (rating IS NULL OR rating BETWEEN 1 AND 10)`: unrated is allowed.
- That unique rule also creates an index starting with `user_id`, so finding one user's entries is fast without a separate index.
- `platform_id` is the platform the user played on, and can be empty. A foreign key on `(game_id, platform_id)` to `game_platforms` makes sure the game is on that platform.
- `notes` holds the user's personal notes, edited in the Edit Game modal. The API trims them, stores an empty note as `NULL`, and allows up to 2,000 characters (checked in the route, not the database).

### genres / game_genres

`genres(id INTEGER PK, name TEXT)` and `game_genres(game_id UUID FK, genre_id INTEGER FK, PRIMARY KEY (game_id, genre_id))`. These power the genre filter and genre counts. Genre IDs come from IGDB.

### platforms / game_platforms

`platforms(id INTEGER PK, name TEXT, slug TEXT UNIQUE)` and `game_platforms(game_id UUID FK, platform_id INTEGER FK, PRIMARY KEY (game_id, platform_id))`. These power the platform filter and platform counts. Platform IDs come from IGDB.

## Relationships

- `users` 1 → many `collection_entries`
- `games` 1 → many `collection_entries`
- `games` many ↔ many `genres`, through `game_genres`
- `games` many ↔ many `platforms`, through `game_platforms`
- `game_platforms` 1 → many `collection_entries`, when a platform is recorded

## Not in Version 1

- Public reviews and review ratings
- A wishlist (Version 1 has five statuses)
- AI conversation, recommendation, or tool-call tables (Version 2)
- Stored statistics. Stats are calculated from `collection_entries` so they can't get out of sync.
