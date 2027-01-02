-- The contract half of 004's expand and contract: the platforms an entry is
-- played on live in collection_entry_platforms now, and no deployed server
-- reads or writes collection_entries.platform_id, so it goes. Dropping the
-- column drops its foreign key to game_platforms with it.
--
-- collection_entries_id_game_id_key (from 004) stays: the new table's foreign
-- key points at it.
ALTER TABLE collection_entries DROP COLUMN platform_id;
