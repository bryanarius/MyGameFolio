# Architecture Decisions: Version 1

## Decided

| Area | Decision | Milestone |
| --- | --- | --- |
| Frontend | React, TypeScript, Vite | Scaffolded / M1 |
| Testing | Vitest and React Testing Library | M1 onward |
| Backend | Node.js, Express, TypeScript | M3 |
| Database | PostgreSQL | M3 |
| Game data | IGDB, called only through Express with server-side credentials | M3 |
| Rating scale | 1 to 10, or unrated | M1 |
| Play status | Playing, Completed, Backlog, Dropped | M1 |
| Analytics | Derived stats, grouping, top-rated games, sorting | M2 |
| Accounts | Sign up, log in, log out; one collection per user | M3 |
| Account name | `display_name`, not a unique username; email identifies the account | M3 |
| Schema | Normalized: shared `games` table, genres and platforms in their own tables | M3 |
| AI | LLM recommendations, tool calling, streaming | Version 2 (M4–M5) |

## Proposed (not locked)

- **One Express app** organized by area (`auth`, `collection`, `games`, `stats`), not separate services.
- **Game cache:** `games` stores only the IGDB fields the UI needs, keyed by `igdb_id`.
- **Database access:** `pg` with parameterized queries, and numbered SQL migration files run by a small script. No ORM.
- **Auth:** password hashing and queries scoped to the logged-in user either way. Leaning toward **sessions** stored in PostgreSQL: logging out takes effect immediately, an HTTP-only cookie keeps the session out of reach of page scripts, and the site and API share one address (Render passes `/api` to the server), so cookies stay first-party. A React Native app could send the same session ID in a header. Needs CSRF protection (SameSite cookies plus a check on changing requests).
- **Stats:** calculated from `collection_entries`, not stored in their own tables.
- **Platforms:** an optional "played on" platform per collection entry; a game can be on many platforms.
- **Notes:** optional column, for the personal-notes stretch goal.

## Still to decide

1. Sessions or JWTs, and how password reset works (stretch goal). A React Native app may use the same API later, and browser cookies are more awkward there, so the choice should work for both.
2. Whether a user can add the same game more than once for different platforms. Current design: one entry per user and game.
3. Whether a wishlist becomes a status or a separate feature after Version 1.
4. Whether public reviews and profiles come after Version 1. Currently out of scope.

## Figma vs Version 1 Scope

The Figma mockups include some ideas beyond Version 1, such as reviews and a wishlist. Those screens are exploration for later versions; the database is designed from the Version 1 scope in the [project outline](../planning/project-outline.md), not from the mockups.
