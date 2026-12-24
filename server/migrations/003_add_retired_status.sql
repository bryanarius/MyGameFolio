-- Adds "retired": you've stopped playing a game that has no ending (Minecraft,
-- Fortnite, Clash Royale). "Completed" isn't true of those, and "dropped"
-- sounds like you gave up. The reasons are in docs/architecture/decisions.md.
--
-- A CHECK constraint can't be edited, only replaced. PostgreSQL named the one
-- from 001 collection_entries_status_check, since it was written without a
-- name. Both changes are in one ALTER TABLE, and the migration runs in a
-- transaction, so there's never a moment with no check at all.
ALTER TABLE collection_entries
  DROP CONSTRAINT collection_entries_status_check,
  ADD CONSTRAINT collection_entries_status_check
    CHECK (status IN ('playing', 'completed', 'backlog', 'dropped', 'retired'));
