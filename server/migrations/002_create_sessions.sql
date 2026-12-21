-- Who is logged in. The reasons for sessions over JWTs are in
-- docs/architecture/decisions.md.

CREATE TABLE sessions (
  -- The browser's cookie holds a random token; this column holds only its
  -- SHA-256 hash. Someone who reads the database can't use what they find
  -- to log in as anyone.
  token_hash text PRIMARY KEY,
  -- Deleting an account logs it out everywhere.
  user_id    uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Makes "every session for this user" fast, for logging out everywhere.
CREATE INDEX sessions_user_id_idx ON sessions (user_id);
