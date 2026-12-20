-- The Version 1 schema. The reasons behind it are in docs/architecture/data-model.md.

CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name  varchar(50)  NOT NULL CHECK (trim(display_name) <> ''),
  email         varchar(255) NOT NULL,
  password_hash varchar(255) NOT NULL,
  created_at    timestamptz  NOT NULL DEFAULT now(),
  updated_at    timestamptz  NOT NULL DEFAULT now()
);

-- Unique without caring about capitals, so Sam@x.com and sam@x.com are one account.
CREATE UNIQUE INDEX users_email_key ON users (lower(email));

-- Genre and platform ids are IGDB's own ids.
CREATE TABLE genres (
  id   integer PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE platforms (
  id   integer PRIMARY KEY,
  name text NOT NULL,
  slug text NOT NULL UNIQUE
);

-- A game is stored once, however many people add it.
CREATE TABLE games (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igdb_id      integer NOT NULL UNIQUE,
  title        text    NOT NULL,
  release_date date,
  cover_url    text,
  summary      text,
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE game_genres (
  game_id  uuid    NOT NULL REFERENCES games (id) ON DELETE CASCADE,
  genre_id integer NOT NULL REFERENCES genres (id),
  PRIMARY KEY (game_id, genre_id)
);

CREATE TABLE game_platforms (
  game_id     uuid    NOT NULL REFERENCES games (id) ON DELETE CASCADE,
  platform_id integer NOT NULL REFERENCES platforms (id),
  PRIMARY KEY (game_id, platform_id)
);

-- One person's copy of a game: their status, rating and notes.
CREATE TABLE collection_entries (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Deleting an account deletes its collection.
  user_id     uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  -- A game can't be deleted while someone still has it.
  game_id     uuid NOT NULL REFERENCES games (id),
  -- The platform they played it on, if they said.
  platform_id integer,
  status      text NOT NULL DEFAULT 'backlog'
              CHECK (status IN ('playing', 'completed', 'backlog', 'dropped')),
  rating      smallint CHECK (rating BETWEEN 1 AND 10),
  notes       text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),

  -- The same game can't be added twice. This also creates the index that makes
  -- "every entry for this user" fast, because user_id comes first.
  UNIQUE (user_id, game_id),

  -- The platform has to be one this game is on. An empty platform skips the check.
  FOREIGN KEY (game_id, platform_id) REFERENCES game_platforms (game_id, platform_id)
);
