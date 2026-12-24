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
| Play status | Playing, Completed, Backlog, Dropped, Retired (see [Retired, for games with no ending](#retired-for-games-with-no-ending)) | M1; Retired added 24 Dec 2026 |
| Analytics | Derived stats, grouping, top-rated games, sorting | M2 |
| Accounts | Sign up, log in, log out; one collection per user | M3 |
| Account name | `display_name`, not a unique username; email identifies the account | M3 |
| Schema | Normalized: shared `games` table, genres and platforms in their own tables | M3 |
| Auth | Sessions stored in PostgreSQL, ID in an HTTP-only cookie (see [Sessions, not JWTs](#sessions-not-jwts)) | M3 |
| AI | LLM recommendations, tool calling, streaming | Version 2 (M4–M5) |

## Proposed (not locked)

- **One Express app** organized by area (`auth`, `collection`, `games`, `stats`), not separate services.
- **Game cache:** `games` stores only the IGDB fields the UI needs, keyed by `igdb_id`.
- **Database access:** `pg` with parameterized queries, and numbered SQL migration files run by a small script. No ORM.
- **Stats:** calculated from `collection_entries`, not stored in their own tables.
- **Platforms:** an optional "played on" platform per collection entry; a game can be on many platforms.
- **Notes:** optional column, for the personal-notes stretch goal.

## Still to decide

1. How password reset works (stretch goal).
2. Whether a user can add the same game more than once for different platforms. Current design: one entry per user and game.
3. Whether a wishlist becomes a status or a separate feature after Version 1.
4. Whether public reviews and profiles come after Version 1. Currently out of scope.

## Sessions, not JWTs

Decided 20 Dec 2026.

**How it works:** at log-in the server creates a random session ID, stores it in a `sessions` table with the user's id and an expiry time, and sends it in a cookie marked `HttpOnly`, `Secure` and `SameSite=Lax`. Each request looks the ID up; log-out deletes the row. Every query is scoped to the logged-in user. Passwords are hashed.

**Why:**
- **Log-out works immediately.** Deleting the row ends the session. A JWT stays valid until it expires, unless we add refresh tokens or a blocklist, which brings back a database lookup.
- **Scripts can't read the session.** An `HttpOnly` cookie is out of reach of JavaScript, so an XSS bug can't steal it. A JWT in `localStorage` can be stolen that way.
- **Cookies stay first-party.** The site and the API share one address (`mygamefolio.com`, with Render passing `/api` to the server), so there's no CORS or cross-site cookie setup. Checked on the live site on 21 Dec 2026: the session cookie passes through the rewrite and survives a reload.
- **JWTs solve a problem we don't have.** Their benefit is checking identity without a shared database, which matters with many servers or services. This app has one server and one database.
- **A mobile app can use it too.** A React Native app can send the same session ID in an `Authorization` header instead of a cookie.

**Costs we accept:**
- One database lookup per request. Small at this scale.
- CSRF protection, because browsers send cookies automatically: `SameSite=Lax` cookies, plus a check of the browser's `Sec-Fetch-Site` header on POST, PUT, PATCH and DELETE requests (`server/src/auth/middleware.ts`). Anything other than `same-origin` or `none` gets a 403. This replaced the planned `Origin` check: behind Render's rewrite, the server's own address isn't the site's address, so comparing `Origin` would need a list of allowed addresses kept in step with the domain. A request with no `Sec-Fetch-Site` header isn't from a modern browser (curl, a mobile app), so it can't carry a visitor's cookies, and it's let through.
- Expired rows need cleaning up now and then.

## Retired, for games with no ending

Decided 24 Dec 2026.

**The problem:** the first four statuses assumed every game can be finished. Many can't: multiplayer and live-service games (Minecraft, Roblox, Call of Duty, Fortnite) and mobile games (Clash Royale, Dokkan Battle, Subway Surfers) are played indefinitely. While you play them, Playing fits. Once you stop, Completed isn't true and Dropped sounds like you gave up on the game.

**The decision:** a fifth status, **Retired**: you've stopped playing a game that has no ending. Backloggd and HowLongToBeat use the same name for it.

**The completion rate changes with it.** It was completed games out of all games, which counted endless games against you, along with games still in progress or not started. It's now completed out of completed plus dropped: *of the games you finished with, how many did you see to the end?* Retired, Playing and Backlog games don't count either way.

**How:** migration `003_add_retired_status.sql` replaces the `CHECK` constraint on `collection_entries.status`; the server's `PLAY_STATUSES` list and the client's status list both gain `retired`.

## Figma vs Version 1 Scope

The Figma mockups include some ideas beyond Version 1, such as reviews and a wishlist. Those screens are exploration for later versions; the database is designed from the Version 1 scope in the [project outline](../planning/project-outline.md), not from the mockups.
