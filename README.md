# MyGameFolio

[![CI](https://github.com/bryanarius/MyGameFolio/actions/workflows/ci.yml/badge.svg)](https://github.com/bryanarius/MyGameFolio/actions/workflows/ci.yml)

An AI-powered game discovery and portfolio app built with **React**, **TypeScript**, **Node.js**, **Express**, **PostgreSQL**, the **IGDB API**, and an **LLM with tool calling and streaming**.

> ✅ **Status:** Version 1 is complete and live at [mygamefolio.com](https://mygamefolio.com). Sign up to keep your own collection, saved in PostgreSQL: search real games through the Express API and IGDB, add them, rate them, track their status, and see what your ratings say about your taste on the Gaming DNA page. Visitors who aren't signed in can try everything on a sample collection. Every game has its own details page, with screenshots and videos, and an Edit Game modal saves status, rating, and personal notes together. Next: the AI layer (Version 2). See the [roadmap](#roadmap).
>
> **Version 1** is the foundation: a game collection, preference analytics, user accounts with PostgreSQL, and IGDB search through an Express API, deployed with a live link. **Version 2** adds the AI layer: LLM recommendations, tool calling, and streaming.

---

# Live Demo

https://mygamefolio.com

Without an account, the demo shows a sample collection, and changes reset when you refresh. Sign up to save your own. The API runs on a free server that sleeps when unused, so the first load after a quiet spell can take up to a minute; the page says so while it waits.

---

# Overview

MyGameFolio lets users build a collection of the games they've played, rate them, track their play status, see what their ratings say about their taste, and get game recommendations grounded in their own collection.

The project is a portfolio application that shows modern full-stack and AI application engineering:

- React + TypeScript component architecture
- Immutable state updates and derived state
- An Express backend that proxies a third-party API
- User accounts and a relational PostgreSQL data model
- IGDB integration with server-side credentials
- Async data fetching with loading states, error handling, and cancellation
- LLM recommendations grounded in the user's data
- Tool calling and streamed responses
- Automated testing from the first milestone
- Production deployment

---

# Screenshots

## Landing Page

![MyGameFolio Landing Page](docs/screenshots/landing.png)

<details>
<summary><strong>View My Collection, Discover, and Gaming DNA</strong></summary>

## My Collection

![MyGameFolio My Collection](docs/screenshots/collection.png)

## Discover

![MyGameFolio Discover](docs/screenshots/discover.png)

## Gaming DNA

![MyGameFolio Gaming DNA](docs/screenshots/gaming-dna.png)

</details>

---

# Core Features

## ✅ Game Collection (M1)

- View your game collection, with cover art from IGDB
- Filter by genre, platform, and play status
- Rate games from 1 to 10
- Track play status: Playing, Completed, Backlog, Dropped, or Retired (for games with no ending, like Minecraft or Clash Royale)

## ✅ Preference Analytics (M2)

- **Gaming DNA page:** completion rate, average rating, genre and platform breakdowns, and your highest-rated games, all calculated from the collection
- Sort by date added, rating, title, or release year

## ✅ Game Search And Accounts (M3)

- ✅ **Discover page:** search IGDB through the Express API, with results as you type
- ✅ Browse trending, popular, newest, or highest-rated games, filtered by genre and platform, through every game IGDB has
- ✅ Add search results to your collection; games you already have are marked
- ✅ Loading, empty, error, and slow-server states, with Try again
- ✅ Sign up, log in, and log out, with sessions stored in PostgreSQL and an HttpOnly cookie
- ✅ Your collection saved in PostgreSQL and available on any device
- ✅ Logged-out visitors browse a sample collection, with a banner saying it isn't saved
- ✅ A landing page for new visitors, with trending games from IGDB
- ✅ A details page for every game, where you can add it, set its status, and rate it
- ✅ Screenshots with a full-size viewer, and trailers that load YouTube only when you press play
- ✅ An Edit Game modal for status, rating, and personal notes, saved together

## AI Recommendations (M4)

- Recommendations based on your collection and ratings
- Recommended games checked against IGDB data

## Tool Calling And Streaming (M5)

- Recommendations stream in as they're generated
- Status updates while the AI uses tools (for example, "Searching IGDB…")
- Cancel a response while it's streaming

---

# Security

**In place now:**

- IGDB (Twitch) credentials live only on the server, set in Render's dashboard and a local `.env` that Git ignores
- The browser talks only to the site, which passes `/api` requests to the Express server. It never contacts IGDB directly
- Search input is validated on the server and escaped before it's sent to IGDB
- Unexpected errors are logged on the server, and visitors only see a general message
- The database enforces the rules too: 1–10 ratings, five statuses, one entry per game, and unique emails
- Passwords are hashed with scrypt, never stored as plain text
- Sessions are stored in PostgreSQL. The browser holds a random token in an HttpOnly cookie that JavaScript can't read, and the database keeps only its SHA-256 hash, so a leaked database can't be used to log in
- Collection routes only read and change the logged-in user's own games, so one account can't reach another's entries by changing an id in the URL
- Requests that change data must come from the site itself (a `Sec-Fetch-Site` check), which blocks cross-site request forgery

**Coming with Version 2:**

- The LLM API key kept on the server, like the IGDB credentials

---

# Automated Testing

- **Vitest:** unit tests for the filter, sort, stat, and update functions
- **React Testing Library:** tests that use the pages the way a person would, including keyboard focus and screen reader announcements
- **Supertest:** tests for the Express routes, error handling, and input checks
- **A fake IGDB:** tests for the IGDB client's token reuse, retries, and failures, without calling the real service
- **PGlite:** a real PostgreSQL that runs inside the tests, to check the database rules and migrations without touching the real database

Tests are written alongside each feature, starting at M1. To check that the tests actually catch problems, the code was broken on purpose in a scratch copy, and the tests caught every break.

---

# Design & Architecture Process

MyGameFolio was planned and designed before development.

## Project Outline

The [project outline](docs/planning/project-outline.md) defines the project's goals, users, scope, screens, and data.

## User Flow

The user flow maps every path through Version 1 before implementation: entry for visitors and logged-in users, sign-up and login, collection actions, search, and stats. It also covers the states that are easy to miss, such as loading, failed saves, expired sessions, and unknown URLs. Version 2's recommendations flow is shown dashed.

**Key:** green = start, blue = screen, yellow = decision, gray = state or message, red = error, dashed box = go to another section.

### 1. Entry

![User Flow: Entry](docs/design/user-flow/1-entry.png)

<details>
<summary><strong>View the other 5 sections</strong></summary>

### 2. Sign Up, Log In, Log Out

![User Flow: Sign Up, Log In, Log Out](docs/design/user-flow/2-sign-up-log-in.png)

### 3. Collection Actions

![User Flow: Collection Actions](docs/design/user-flow/3-collection-actions.png)

### 4. Search And Add

![User Flow: Search And Add](docs/design/user-flow/4-search-and-add.png)

### 5. Stats

![User Flow: Stats](docs/design/user-flow/5-stats.png)

### 6. Version 2: Recommendations (Planned)

![User Flow: Version 2 Recommendations](docs/design/user-flow/6-version-2-recommendations.png)

</details>

See the [full diagram](docs/design/user-flow.png) on one page, or the editable source in [docs/design/user-flow.excalidraw](docs/design/user-flow.excalidraw).

## Low-Fidelity Wireframes

Low-fidelity wireframes set the layout, content, and main interactions of each Version 1 screen before visual design. The yellow notes beside each screen describe the states the drawing doesn't show, such as loading, empty, and error states.

### Collection (Home)

![Low-Fidelity Collection](docs/design/low-fi/1-collection.png)

<details>
<summary><strong>View the other 4 screens</strong></summary>

### Stats

![Low-Fidelity Stats](docs/design/low-fi/2-stats.png)

### Search

![Low-Fidelity Search](docs/design/low-fi/3-search.png)

### Sign Up

![Low-Fidelity Sign Up](docs/design/low-fi/4-sign-up.png)

### Log In

![Low-Fidelity Log In](docs/design/low-fi/5-log-in.png)

</details>

The editable source is [docs/design/low-fi/low-fi-wireframes.excalidraw](docs/design/low-fi/low-fi-wireframes.excalidraw).

## High-Fidelity Mockups

The high-fidelity mockups set the visual design for Version 1: a dark theme with coral actions and teal accents, applied to every screen in the user flow. They use the Version 1 decisions throughout: 1–10 ratings, four play statuses, and genre, platform, and status filters.

### My Collection

![High-Fidelity My Collection](docs/design/high-fi/1-collection.png)

<details>
<summary><strong>View the other 8 screens</strong></summary>

### Gaming DNA (Stats)

![High-Fidelity Gaming DNA](docs/design/high-fi/2-gaming-dna.png)

### Discover (Search)

![High-Fidelity Discover](docs/design/high-fi/3-discover.png)

### Add Game

![High-Fidelity Add Game](docs/design/high-fi/4-add-game.png)

### Edit Game

![High-Fidelity Edit Game](docs/design/high-fi/5-edit-game.png)

### Empty Collection

![High-Fidelity Empty Collection](docs/design/high-fi/6-empty-collection.png)

### Sign In

![High-Fidelity Sign In](docs/design/high-fi/7-sign-in.png)

### Sign In Error

![High-Fidelity Sign In Error](docs/design/high-fi/8-sign-in-error.png)

### Sign Up

![High-Fidelity Sign Up](docs/design/high-fi/9-sign-up.png)

</details>

<details>
<summary><strong>View the 17 screens designed beyond the first plan</strong></summary>

These were designed after the first plan. The landing page's hero, Trending Right Now, closing call to action, and footer are built; the rest aren't yet. The [roadmap](docs/planning/roadmap.md) says which ones come next.

### Landing: Hero

![High-Fidelity Landing: Hero](docs/design/high-fi/10-landing-hero.png)

### Landing: Trending Right Now

![High-Fidelity Landing: Trending Right Now](docs/design/high-fi/11-landing-trending.png)

### Landing: Your Games, Your Journey

![High-Fidelity Landing: Your Games, Your Journey](docs/design/high-fi/12-landing-your-journey.png)

### Landing: Gaming DNA

![High-Fidelity Landing: Gaming DNA](docs/design/high-fi/13-landing-gaming-dna.png)

### Landing: Personalized Discovery

![High-Fidelity Landing: Personalized Discovery](docs/design/high-fi/14-landing-discovery.png)

### Landing: Final Call to Action and Footer

![High-Fidelity Landing: Final Call to Action and Footer](docs/design/high-fi/15-landing-footer.png)

### Forgot Password

![High-Fidelity Forgot Password](docs/design/high-fi/16-forgot-password.png)

### Reset Password

![High-Fidelity Reset Password](docs/design/high-fi/17-reset-password.png)

### Reset Email Sent

![High-Fidelity Reset Email Sent](docs/design/high-fi/18-reset-email-sent.png)

### Game Details

![High-Fidelity Game Details](docs/design/high-fi/19-game-details.png)

### My Profile

![High-Fidelity My Profile](docs/design/high-fi/20-my-profile.png)

### Account Settings

![High-Fidelity Account Settings](docs/design/high-fi/21-account-settings.png)

### Gaming Dashboard

![High-Fidelity Gaming Dashboard](docs/design/high-fi/22-gaming-dashboard.png)

### Reviews and Ratings

![High-Fidelity Reviews and Ratings](docs/design/high-fi/23-reviews.png)

### Write a Review

![High-Fidelity Write a Review](docs/design/high-fi/24-write-review.png)

### Edit a Review

![High-Fidelity Edit a Review](docs/design/high-fi/25-edit-review.png)

### Discover on Mobile (390 px)

![High-Fidelity Discover on Mobile (390 px)](docs/design/high-fi/26-discover-mobile.png)

</details>

The editable design is in **[Figma](https://www.figma.com/design/AoJqZqCnzEYoyzE4emaHYp/My-GameFolio)**. The [project outline](docs/planning/project-outline.md) defines what Version 1 includes.

## Version 2 Design: Backlit

After Version 1 shipped, every main page was redesigned so the game art leads: big covers and screenshots on graphite, Archivo for type, and colour kept for the five play statuses. It's designed for desktop and phones but not built yet. The [design notes](docs/design/v2/README.md) explain what changed and why, and list all 18 screens.

![Backlit Landing Page](docs/design/v2/landing-desktop.jpg)

<details>
<summary><strong>View more Version 2 screens</strong></summary>

### My Collection

![Backlit My Collection](docs/design/v2/collection-desktop.jpg)

### Game Details

![Backlit Game Details](docs/design/v2/game-details-desktop.jpg)

### Discover

![Backlit Discover](docs/design/v2/discover-desktop.jpg)

### Gaming DNA

![Backlit Gaming DNA](docs/design/v2/gaming-dna-desktop.jpg)

### Phone (390 px)

<p>
  <img src="docs/design/v2/landing-phone.jpg" alt="Backlit landing page on a phone" width="240">
  <img src="docs/design/v2/collection-phone.jpg" alt="Backlit collection on a phone" width="240">
  <img src="docs/design/v2/discover-phone-filters.jpg" alt="Backlit Discover filters on a phone" width="240">
</p>

</details>

## Architecture

The browser only talks to the site, which passes `/api` requests to the Express server. The server is the only part that talks to IGDB, keeping the Twitch credentials out of the browser, and it runs SQL against PostgreSQL for accounts, sessions, and saved collections. All of it is live.

![MyGameFolio System Architecture](docs/architecture/mygamefolio-system.svg)

<details>
<summary><strong>View the database design (ERD)</strong></summary>

The PostgreSQL schema is normalized for the Version 1 features: one shared `games` table cached from IGDB, genres and platforms in their own tables, and one collection entry per user and game, with checks for the five play statuses and 1–10 ratings, plus a sessions table that stores only a hash of each login token.

![MyGameFolio ERD](docs/architecture/mygamefolio-erd.svg)

</details>

More detail, including the data model and which decisions are still open, is in [docs/architecture](docs/architecture/README.md).

## From Concept to Production

```text
Project Outline
    ↓
User Flow
    ↓
Low-Fidelity Wireframes
    ↓
High-Fidelity Mockups
    ↓
Implementation (M1–M5)
    ↓
Automated Testing
    ↓
Production Deployment
```

---

# Tech Stack

| Layer              | Technology                                   |
| ------------------ | -------------------------------------------- |
| Frontend           | React, TypeScript, React Router, Vite        |
| Backend            | Node.js, Express, TypeScript                 |
| Database           | PostgreSQL on Neon, plain SQL migrations     |
| External API       | IGDB                                         |
| AI                 | LLM with tool calling and streaming (planned) |
| Testing            | Vitest, React Testing Library, Supertest, PGlite |
| Linting            | ESLint, typescript-eslint                    |
| Hosting            | Render (static site and web service)         |
| Package Management | npm                                          |
| Version Control    | Git & GitHub                                 |

---

# Project Structure

```text
MyGameFolio/
├── client/               # React + TypeScript app (Vite)
│   └── src/
│       ├── api/          # Calls to the Express API
│       ├── auth/         # Who's logged in, shared through React context
│       ├── components/   # Reusable UI pieces, each with its own CSS file
│       ├── data/         # The sample collection
│       ├── hooks/        # Custom hooks: the collection, game search, trending
│       ├── lib/          # Pure functions: filtering, sorting, stats, updates
│       ├── pages/        # Landing, My Collection, Discover, Gaming DNA, sign-in, sign-up, 404
│       ├── styles/       # Styles shared across pages
│       └── types/        # Shared TypeScript types
├── server/               # Express + TypeScript API
│   ├── migrations/       # Numbered SQL files that build the database
│   └── src/
│       ├── auth/         # Sign-up, log-in, log-out, sessions, requireUser
│       ├── collection/   # Collection routes, limited to the logged-in user
│       ├── db/           # Migration runner
│       ├── games/        # Game search and trending routes
│       └── igdb/         # IGDB client: tokens, queries, errors
├── render.yaml           # Render Blueprint for the site and API
└── docs/
    ├── planning/    # Project outline and roadmap
    ├── design/      # User flow, wireframes, and mockups
    └── architecture/
```

---

# Roadmap

The full step-by-step checklist is in [docs/planning/roadmap.md](docs/planning/roadmap.md).

Version 1 comes first because the AI depends on it: the LLM API key has to stay on a server, and Version 1 is where the server gets built.

## ✅ Version 1: Foundation

### ✅ Phase 0: Planning and Design

- [x] Client scaffold (Vite, React, TypeScript, Vitest)
- [x] Project outline
- [x] User flow
- [x] Low-fidelity wireframes
- [x] High-fidelity mockups

### ✅ M1: Game Collection

- [x] Collection list from static data
- [x] Filtering
- [x] Rating with immutable state updates
- [x] Deploy the client with a live link

### ✅ M2: Preference Analytics

- [x] Derived stats, grouping, and sorting

### ✅ M3: Server, Accounts, And Game Search

- [x] Express server, deployed on Render
- [x] PostgreSQL schema and migrations
- [x] Sign up, log in, and log out
- [x] Collections saved per user
- [x] Backend proxy for IGDB
- [x] Search with loading, error, and cancellation handling
- [x] Deploy Version 1 with a live link

### ✅ Designed Pages

- [x] Landing page for visitors who aren't signed in
- [x] Retired status for games with no ending
- [x] Game details page, linked from every game card
- [x] Game screenshots and videos
- [x] Discover with filters, sort, and a cover grid
- [x] Edit Game modal, with notes
- [x] Every page laid out for phones (390 px)
- [x] Architecture diagram and ERD redrawn to match what's built

## Version 2: AI Layer

### M4: LLM Recommendations

- [ ] Recommendations grounded in the user's collection

### M5: Tool Calling + Streaming

- [ ] Streamed responses, tool status UI, and cancel

### M6: Testing, Deployment, Architecture

- [ ] End-to-end tests, Version 2 deployment, and architecture docs

---

# Installation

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

# Lessons Learned

- **Passing tests aren't the same as useful tests.** Breaking the code on purpose showed which tests would have caught a real bug, and which ones only looked thorough.
- **Derive values instead of storing them.** Filtered lists, stats, and loading states are calculated from the collection on each render, so they can't drift out of sync.
- **Searching as you type needs two things:** waiting for a pause in typing to avoid a request per letter, and cancelling old requests so a slow answer can't replace a newer one.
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
