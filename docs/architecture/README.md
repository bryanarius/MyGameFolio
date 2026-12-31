# Architecture

How Version 1 is built and deployed, as it runs today at [mygamefolio.com](https://mygamefolio.com).

## System Architecture

![MyGameFolio System Architecture](mygamefolio-system.svg)

The same flow as a Mermaid diagram, which GitHub draws directly:

```mermaid
flowchart TB
    B["Browser: React + TypeScript (Vite)"] -->|page load| S["Render static site: built files"]
    B -->|"fetch /api/… with the session cookie"| R["Render rewrite: /api/* → API"]
    B -.->|images and videos| M["images.igdb.com · YouTube"]
    R --> MW["Express middleware: json · cookies · Sec-Fetch-Site check"]
    MW --> AU["/api/auth"]
    MW --> CO["/api/collection (requireUser)"]
    MW --> GA["/api/games"]
    AU --> PG[(PostgreSQL on Neon)]
    CO --> PG
    CO --> IG["IGDB client"]
    GA --> IG
    IG --> TW["Twitch OAuth"]
    IG --> API["IGDB API"]
```

**How a request moves:**

1. **The page.** The browser loads `index.html` and the JavaScript from Render's static site. React Router then handles every URL in the browser; the site's second rewrite sends any path to `index.html`, so refreshing or sharing `/games/26226` works.
2. **An API call.** The React app calls `/api/…` on the same address. The static site's first rewrite passes it to the Express service, so the browser only ever sees one address: no CORS setup, and the session cookie is sent automatically. It's `HttpOnly`, so JavaScript can't read it.
3. **Middleware.** Every request goes through `express.json`, `cookieParser`, and `rejectCrossSite`, which refuses changing requests (POST, PATCH, DELETE) from other sites by checking the browser's `Sec-Fetch-Site` header.
4. **Routes.** `/api/auth` signs people up and in (scrypt password hashes, a session row per login). `/api/collection` runs `requireUser` first and only ever touches the signed-in user's rows. `/api/games` searches, browses, and looks games up.
5. **Data.** Routes run parameterized SQL against PostgreSQL on Neon. The **IGDB client** is the only code that talks to IGDB: it gets a Twitch token with the server's credentials, keeps it in memory, and retries once if it's rejected. Searches fetch a 200-match pool and re-rank it; browsing lets IGDB page with `offset` and `/games/count`.
6. **Errors.** Anything a route throws reaches `errorHandler`, which turns an `AppError` into `{ error }` with the right status; unknown paths get `notFoundHandler`'s 404.

**Not on the request path:**

- **Images and videos** load straight from IGDB's image server and YouTube (`youtube-nocookie.com`, only when someone presses play), not through our server.
- **Secrets** (`TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`, `DATABASE_URL`) are set in Render's dashboard and never committed. Local development uses `server/.env` and Neon's `development` branch; the live site uses the `main` branch.
- **Deploys:** GitHub Actions runs lint, type checks, tests, and the build on every push, and Render redeploys each service only after that passes. Each service has its own root folder, so a push only redeploys the part that changed.

**Why it's built this way:** the decisions behind the main choices (sessions over JWTs, the `Sec-Fetch-Site` check, one address through a rewrite) are in [decisions.md](decisions.md). Version 2's AI features will add routes to the same server, so the API key stays on the server too.

## Database (ERD)

![MyGameFolio ERD](mygamefolio-erd.svg)

The schema as built by migrations 001–003. It's normalized: one shared `games` table cached from IGDB, with genres and platforms in their own tables, one `collection_entries` row per user and game, and a `sessions` table that stores only a hash of each login's cookie token. Each line runs from a primary key to the foreign key that points at it, with the crow's foot on the "many" side. The dashed line is the two-column foreign key that makes the played-on platform one the game is actually on. Reviews, a wishlist, and AI tables are deliberately left out of Version 1. See [data-model.md](data-model.md) for the tables and constraints, and [decisions.md](decisions.md) for what's decided and what's still open.

## Files

| File | Purpose |
| --- | --- |
| `mygamefolio-system.svg` / `.png` | System architecture diagram (Version 1, as built) |
| `mygamefolio-erd.svg` / `.png` | Database ERD (as built) |
| `*.dot` | Editable Graphviz source for both diagrams |
| `data-model.md` | Tables, columns, constraints, and relationships |
| `decisions.md` | Decided, proposed, and still-open architecture choices |

To regenerate a diagram after editing its `.dot` file, run Graphviz (install it with `brew install graphviz`):

```bash
dot -Tsvg mygamefolio-system.dot -o mygamefolio-system.svg
dot -Tsvg mygamefolio-erd.dot -o mygamefolio-erd.svg
```

Or paste the `.dot` file into an online Graphviz viewer and download the SVG.
