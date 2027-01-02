# MyGameFolio

[![CI](https://github.com/bryanarius/MyGameFolio/actions/workflows/ci.yml/badge.svg)](https://github.com/bryanarius/MyGameFolio/actions/workflows/ci.yml)

An AI-powered game discovery and portfolio app built with **React**, **TypeScript**, **Node.js**, **Express**, **PostgreSQL**, the **IGDB API**, and an **LLM with tool calling and streaming**.

**Live at [mygamefolio.com](https://mygamefolio.com).** Without an account you get a sample collection to try (changes reset on refresh); sign up to keep your own. The API runs on a free server that sleeps, so the first load after a quiet spell can take up to a minute, and the page says so while it waits.

> **Status:** Version 1 (collection, analytics, accounts, IGDB search) is complete. The Version 2 "Backlit" redesign is live on the landing page, My collection, and game details. **Next: M4, LLM recommendations grounded in your collection.** See the [roadmap](#roadmap).

![MyGameFolio landing page](docs/screenshots/v2/landing-desktop.jpg)

---

# Before And After

Version 1 shipped with a generic dark theme: small boxed covers, the same header block on every page, and cards full of dropdowns. The Backlit redesign lets the game art lead, with big covers and screenshots on graphite, Archivo for headings, and colour saved for the five play statuses. The [design notes](docs/design/v2/README.md) explain each change.

| Version 1 | Backlit |
| --- | --- |
| ![Version 1 landing page](docs/screenshots/v1/landing-desktop.jpg) | ![Backlit landing page](docs/screenshots/v2/landing-desktop.jpg) |
| ![Version 1 collection](docs/screenshots/v1/collection-desktop.jpg) | ![Backlit collection](docs/screenshots/v2/collection-desktop.jpg) |

<details>
<summary><strong>On a phone, and the game details page</strong></summary>

| Version 1 | Backlit |
| --- | --- |
| <img src="docs/screenshots/v1/landing-phone.jpg" alt="Version 1 landing page on a phone" width="300"> | <img src="docs/screenshots/v2/landing-phone.jpg" alt="Backlit landing page on a phone" width="300"> |
| ![Version 1 game details](docs/screenshots/v1/game-details-desktop.jpg) | ![Backlit game details](docs/screenshots/v2/game-details-desktop.jpg) |

Every page, at desktop and phone widths, is in [docs/screenshots](docs/screenshots).

</details>

---

# Features

**Built:**

- **Collection:** a cover wall of your games, with status chips (Playing, Backlog, Completed, Dropped, Retired) that filter it, genre and platform filters, and sorting. Each cover opens an Edit modal for status, a 1–10 rating, and notes.
- **Gaming DNA:** completion rate, average rating, genre and platform breakdowns, and your top-rated games, all worked out from the collection.
- **Discover:** search IGDB as you type, or browse trending, popular, newest, or highest-rated games by genre and platform.
- **Game details:** a hero over the game's own screenshot, a screenshot viewer, and trailers that load YouTube only when you press play.
- **Accounts:** sign up, log in, and log out, with your collection saved in PostgreSQL. Visitors who aren't signed in get a sample collection.
- **Landing page:** a hero that crossfades through trending games' screenshots (with a pause button, and still for reduced motion), ranked trending games, and real cards from the sample collection.
- Laid out for phones, with keyboard and screen reader support tested throughout.

**Next:**

- **M4:** recommendations grounded in your collection and ratings, checked against IGDB.
- **M5:** streamed responses, status updates while the AI uses tools ("Searching IGDB…"), and cancel.

---

# Tech Stack

| Layer              | Technology                                       |
| ------------------ | ------------------------------------------------ |
| Frontend           | React, TypeScript, React Router, Vite            |
| Backend            | Node.js, Express, TypeScript                     |
| Database           | PostgreSQL on Neon, plain SQL migrations         |
| External API       | IGDB                                             |
| AI                 | LLM with tool calling and streaming (next)       |
| Testing            | Vitest, React Testing Library, Supertest, PGlite |
| Linting            | ESLint, typescript-eslint                        |
| Hosting            | Render (static site and web service), GitHub Actions CI |

## Architecture

The browser only talks to the site, which passes `/api` requests to the Express server. The server is the only part that talks to IGDB, keeping the Twitch credentials out of the browser, and it runs SQL against PostgreSQL for accounts, sessions, and collections.

![MyGameFolio system architecture](docs/architecture/mygamefolio-system.svg)

<details>
<summary><strong>The database design (ERD)</strong></summary>

A normalized schema: one shared `games` table cached from IGDB, genres and platforms in their own tables, one collection entry per user and game (with checks for the five statuses and 1–10 ratings), and a sessions table that stores only a hash of each login token.

![MyGameFolio ERD](docs/architecture/mygamefolio-erd.svg)

</details>

More detail, including the data model and open decisions, is in [docs/architecture](docs/architecture/README.md).

---

# Engineering Highlights

## Security

- IGDB credentials live only on the server (Render's dashboard, and a Git-ignored `.env` locally); the browser never contacts IGDB.
- Passwords are hashed with scrypt. Sessions live in PostgreSQL; the browser holds a random token in an HttpOnly cookie, and the database keeps only its SHA-256 hash, so a leaked database can't be used to log in.
- Collection routes only touch the logged-in user's own games, so changing an id in the URL can't reach someone else's.
- Requests that change data must come from the site itself (a `Sec-Fetch-Site` check), which blocks cross-site request forgery.
- Input is validated on the server and escaped before it reaches IGDB; the database enforces the same rules (ratings, statuses, one entry per game, unique emails).
- Unexpected errors are logged on the server; visitors see a general message.
- Coming with M4: the LLM API key kept on the server in the same way.

## Testing

- **Vitest** for the pure functions (filters, sorting, stats, updates), and **React Testing Library** for pages used the way a person would, including keyboard focus and screen reader announcements.
- **Supertest** for the Express routes, a **fake IGDB** for the client's token reuse, retries, and failures, and **PGlite**, a real PostgreSQL inside the tests, for the database rules and migrations.
- Tests are written with each feature, and CI must pass before Render deploys. To check the tests catch real problems, the code was broken on purpose in a scratch copy; the tests caught every break.

---

# Design Process

Planned and designed before it was built:

```text
Project outline → User flow → Low-fi wireframes → High-fi mockups → Build (M1–M3)
    → Backlit redesign in Figma → Rebuild page by page → M4–M6
```

| User flow | Low-fi wireframe | Backlit mockup |
| --- | --- | --- |
| ![User flow: entry](docs/design/user-flow/1-entry.png) | ![Low-fi collection](docs/design/low-fi/1-collection.png) | ![Backlit collection mockup](docs/design/v2/collection-desktop.jpg) |

Every stage, with all its screens, is in [docs/design](docs/design/README.md). The [project outline](docs/planning/project-outline.md) defines the goals and scope, and the editable designs are in [Figma](https://www.figma.com/design/AoJqZqCnzEYoyzE4emaHYp/My-GameFolio).

---

# Project Structure

```text
MyGameFolio/
├── client/               # React + TypeScript app (Vite)
│   └── src/
│       ├── api/          # Calls to the Express API
│       ├── auth/         # Who's logged in, shared through React context
│       ├── components/   # UI pieces, each with its own CSS file
│       ├── data/         # The sample collection
│       ├── hooks/        # Custom hooks: the collection, search, trending, rotation
│       ├── lib/          # Pure functions: filtering, sorting, stats, updates
│       ├── pages/        # Landing, My collection, Discover, Game details, Gaming DNA, sign-in, sign-up, 404
│       ├── styles/       # Styles shared across pages
│       ├── test/         # Test setup and helpers
│       └── types/        # Shared TypeScript types
├── server/               # Express + TypeScript API
│   ├── migrations/       # Numbered SQL files that build the database
│   └── src/
│       ├── auth/         # Sign-up, log-in, log-out, sessions, requireUser
│       ├── collection/   # Collection routes, limited to the logged-in user
│       ├── db/           # Migration runner
│       ├── games/        # Search, trending, and game details routes
│       └── igdb/         # IGDB client: tokens, queries, errors
├── render.yaml           # Render Blueprint for the site and API
└── docs/
    ├── planning/         # Project outline and roadmap
    ├── design/           # User flow, wireframes, mockups, Backlit
    ├── architecture/     # System diagram, ERD, data model, decisions
    └── screenshots/      # The live site before (v1) and after (v2) the redesign
```

---

# Getting Started

## Requirements

- Node.js 22.22+
- npm

## 1. Clone the Repository

```bash
git clone https://github.com/bryanarius/MyGameFolio.git
cd MyGameFolio
```

## 2. Install and Configure

```bash
npm run setup
cp server/.env.example server/.env
```

IGDB uses Twitch accounts, so register an app in the [Twitch developer console](https://dev.twitch.tv/console) and put its Client ID and Client Secret in `server/.env`. Then add the connection string of a PostgreSQL database (such as a free [Neon](https://neon.com) one) as `DATABASE_URL`, and create the tables:

```bash
npm run migrate --prefix server
```

## 3. Start the Client and Server

```bash
npm run dev
```

This starts both: the site at http://localhost:5173 and the API at http://localhost:3000. Press Ctrl+C to stop them.

---

# Running Tests

Run every test once from the repo root:

```bash
npm test
```

Or run `npm test` inside `client/` or `server/` to rerun tests as you edit.

---

# Roadmap

- ✅ **Version 1:** planning and design, M1 (collection), M2 (analytics), M3 (Express, PostgreSQL, accounts, IGDB), and deployment.
- ✅ **Backlit groundwork and first pages:** tokens, header, landing page, My collection, game details.
- **Next, M4:** LLM recommendations grounded in the user's collection. It comes before the remaining Backlit pages because the project is sold as AI-powered.
- **Then:** the rest of Backlit (Discover, Gaming DNA, sign-in), a profile page, verified emails, Google sign-in, M5 (tool calling and streaming), and M6 (end-to-end tests and architecture docs).

The full checklist is in [docs/planning/roadmap.md](docs/planning/roadmap.md).

---

# Lessons Learned

- **Passing tests aren't the same as useful tests.** Breaking the code on purpose showed which tests would have caught a real bug, and which only looked thorough.
- **Passing tests don't mean a page looks right either.** The redesigned landing page passed every test but looked wrong on phones; comparing screenshots with the design found the problems.
- **Derive values instead of storing them.** Filtered lists, stats, and loading states are calculated on each render, so they can't drift out of sync.
- **Searching as you type needs two things:** waiting for a pause in typing, and cancelling old requests so a slow answer can't replace a newer one.
- **Know how your host decides to deploy.** Render rebuilds a service only if the last commit of a push touches its folder, so a push ending in a docs commit once skipped a whole redesign.
- **One place should own each setting.** A `plan` line in `render.yaml` would have silently overwritten the plan chosen in Render's dashboard.
- **Run migrations through the tool, not by hand.** SQL pasted into the database isn't recorded, so the migration tool doesn't know it ran.

---

# Acknowledgements

Game data and cover art are provided by **IGDB**.

https://www.igdb.com/

MyGameFolio is an educational portfolio project and is not affiliated with or endorsed by IGDB, Twitch, or any game publisher. Game titles, cover art, and related trademarks shown in the app and mockups are the property of their respective owners.

---

# License

© 2026 bryanarius. All rights reserved.

This repository is public for portfolio review. No license is granted to copy, modify, distribute, or use the code.
