-- A game can be played on more than one platform (PS5 and Switch, say), so the
-- platforms an entry is played on move to their own table, one row each.
--
-- Expand, then contract: collection_entries.platform_id stays for now, so the
-- server that's live while this runs keeps working. A later migration drops it
-- once the server that reads this table is deployed.

-- Lets the new table check that its game is the entry's own game (below). id is
-- already unique, so this can never fail; a foreign key just needs it declared.
ALTER TABLE collection_entries ADD CONSTRAINT collection_entries_id_game_id_key UNIQUE (id, game_id);

CREATE TABLE collection_entry_platforms (
  entry_id    uuid    NOT NULL,
  -- The entry's game, repeated here so the second foreign key can use it.
  game_id     uuid    NOT NULL,
  platform_id integer NOT NULL,
  -- Each platform once per entry.
  PRIMARY KEY (entry_id, platform_id),
  -- The entry, with its own game (not some other game). Removing the entry
  -- removes its platforms.
  FOREIGN KEY (entry_id, game_id) REFERENCES collection_entries (id, game_id) ON DELETE CASCADE,
  -- Only a platform the game is on.
  FOREIGN KEY (game_id, platform_id) REFERENCES game_platforms (game_id, platform_id)
);

-- The platform each entry already had.
INSERT INTO collection_entry_platforms (entry_id, game_id, platform_id)
SELECT id, game_id, platform_id FROM collection_entries WHERE platform_id IS NOT NULL;
