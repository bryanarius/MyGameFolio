# MyGameFolio: Project Outline

## 1. Overview

MyGameFolio is a web app for keeping track of the games you've played. You build a collection, rate each game, and see what your ratings say about your taste. Later, an AI recommends what to play next based on that collection.

It replaces scattered notes, spreadsheets, and memory with one place that understands what you like.

## 2. Target User

Players who play a lot of games across platforms and want one place to track and rate them.

- **Today they use:** notes apps, spreadsheets, store libraries split across Steam, PlayStation, Nintendo, and Xbox, or nothing at all.
- **What's annoying about that:** no single view of everything they've played, no easy way to see patterns in what they enjoy, and recommendations based on store sales instead of their own taste.

## 3. Goals

**For users:**

- Create an account so their collection is saved and available on any device
- Build a game collection, rate each game, and track play status
- Filter and sort the collection
- See stats about their taste (favorite genres, average ratings)
- Find any game through search and add it to the collection
- (Version 2) Get recommendations grounded in their own collection

**As a portfolio project, it shows:**

- React + TypeScript component design and immutable state updates
- Derived state and data transformation (grouping, counting, sorting)
- An Express backend that keeps third-party credentials off the client
- Authentication and a relational PostgreSQL data model
- Async data fetching with loading states, error handling, and cancellation
- (Version 2) An AI application front end: LLM tool calling, streamed responses, and tool status UI
- Tests written alongside features, and a deployed app

## 4. Features by Milestone

The project ships in two versions. **Version 1 (M1–M3)** is the foundation and is the MVP. **Version 2 (M4–M6)** adds the AI layer.

### Version 1: Foundation (MVP)

#### M1: Game Collection

Front end only, using built-in sample data.

- **MVP:** View the collection as a list of games
- **MVP:** Filter by genre, platform, and play status
- **MVP:** Rate a game from 1 to 10, or leave it unrated
- **MVP:** Set a play status for each game: Playing, Completed, Backlog, Dropped, or Retired (for a game with no ending that you've stopped playing)
- **Stretch:** Remove a game from the collection
- **Stretch:** Personal notes on a game

#### M2: Preference Analytics

- **MVP:** Stats: total games, average rating, and games per genre, platform, and play status
- **MVP:** Top-rated games
- **MVP:** Sort the collection by rating, title, or release year
- **Stretch:** Charts for the stats

#### M3: Server, Accounts, and Game Search (Express + PostgreSQL + IGDB)

- **MVP:** Sign up, log in, and log out
- **MVP:** Each user's collection is saved in PostgreSQL and available on any device
- **MVP:** Logged-out visitors can browse a sample collection; signing up lets them build their own
- **MVP:** Search IGDB by title through the Express API
- **MVP:** Search results with cover art, release year, genres, and platforms
- **MVP:** Add a search result to the collection
- **MVP:** Loading and error states. Typing a new search cancels the previous request.
- **MVP:** Deployed with a live link
- **Stretch:** Game detail view
- **Stretch:** Password reset by email

### Version 2: AI Layer

#### M4: AI Recommendations

- Recommendations based on the collection, ratings, and play status, each with a short reason
- Recommended games checked against IGDB, so the AI can't invent games that don't exist
- The LLM API key stays on the server

#### M5: Tool Calling + Streaming

- Recommendations stream in as they're generated
- The AI can search IGDB as a tool, and the UI shows the tool status ("Searching IGDB…")
- Cancel a response while it's streaming

#### M6: Testing, Deployment, Architecture

- End-to-end test of the main user flow
- Version 2 deployment
- Final architecture diagram and README

## 5. Out of Scope

- **AI features in Version 1.** The AI needs a server to keep its API key secret, and Version 1 is where the server gets built. Version 1 also creates the collection data that the AI's recommendations depend on. Building the foundation first means the AI has real data to work with.
- **Social sign-in (Google, Discord, etc.).** Email and password accounts cover the MVP. Third-party sign-in adds OAuth setup for each provider.
- **Email verification.** The MVP doesn't send email; a stretch goal covers password reset.
- **Social features** (public profiles, sharing, following, comments). They aren't part of the core idea of a personal collection.
- **Mobile app.** The web app will be responsive, so it works on a phone browser. A React Native app is an idea for after Version 1 (see the [roadmap](roadmap.md)).
- **Importing from Steam, PlayStation, or other stores.** Every store has a different API and its own auth. Possibly a future stretch goal.

## 6. User Stories

1. As a player, I want to see all my games in one list so that I know what I've played.
2. As a player, I want to rate a game so that I remember how much I liked it.
3. As a player, I want to mark a game as Playing, Completed, Backlog, or Dropped so that I know where I am with each one.
4. As a player, I want to filter by genre, platform, or status so that I can find games quickly.
5. As a player, I want to see stats about my collection so that I understand my taste.
6. As a player, I want to sort my collection by rating so that I can see my favorites.
7. As a player, I want to search for any game and add it so that my collection isn't limited to sample data.
8. As a visitor, I want to try the app with sample data before signing up so that I know whether it's worth it.
9. As a player, I want an account so that my collection is saved and I can open it on any device.
10. (Version 2) As a player, I want recommendations based on my collection so that I find games I'll actually enjoy.
11. (Version 2) As a player, I want to see what the AI is doing while it works so that I trust its suggestions.

## 7. Pages / Screens

Each screen is its own page with its own URL. A header links the pages and shows Log in / Sign up or the user's name and Log out. Logged-out visitors see a sample collection, so the app never looks empty in a demo. Visitors can filter and sort the sample games; rating, changing status, or adding a game shows a "Sign up to save" prompt. A new account starts with an empty collection, and the empty state points to Search. After signing up or logging in, users go back to the page they came from (for example, Search results). Unknown URLs show a 404 page with a link home.

The full user flow is in [docs/design/user-flow.excalidraw](../design/user-flow.excalidraw).

**Version 1**

1. **Collection:** the game list, filters, sort, a rating control, and status on each game. This is the home screen.
2. **Stats:** stats about your taste and the top-rated games.
3. **Search:** a search box and results, each with an "Add to collection" button.
4. **Sign up**
5. **Log in**

**Version 2**

6. **Recommendations:** a "Recommend games" button, streamed results with reasons, tool status messages, and a cancel button.

## 8. Data

Stored in PostgreSQL from M3 on. In M1–M2, the collection is sample data in the front end.

**Users**

| Field         | Required? | Comes from                   |
| ------------- | --------- | ---------------------------- |
| ID            | Yes       | The database                 |
| Email         | Yes       | The user (unique)            |
| Password hash | Yes       | The server (never the plain password) |
| Display name  | Yes       | The user                     |
| Created at    | Yes       | The database                 |

**Games** (shared by all users, cached from IGDB)

| Field        | Required?                  | Comes from |
| ------------ | -------------------------- | ---------- |
| ID           | Yes                        | The database |
| IGDB game ID | Yes (unique)               | IGDB (sample data in M1) |
| Title        | Yes                        | IGDB |
| Cover image  | No (some games lack one)   | IGDB |
| Release date | No (unreleased games)      | IGDB |
| Summary      | No                         | IGDB |
| Genres       | Can be none                | IGDB, stored in a `genres` table |
| Platforms    | Can be none                | IGDB, stored in a `platforms` table |

**Collection entries** (one row per user and game)

| Field       | Required?               | Comes from |
| ----------- | ----------------------- | ---------- |
| User        | Yes                     | The logged-in user |
| Game        | Yes                     | A row in Games |
| Played on   | No                      | The user (one of the game's platforms) |
| Rating      | No (unrated is allowed) | The user (1–10) |
| Play status | Yes                     | The user (defaults to Backlog) |
| Notes       | No (stretch goal)       | The user |
| Date added  | Yes                     | The database |

A user can't add the same game twice (user + game is unique). Storing each game once, instead of copying its details into every user's collection, means IGDB data is updated in one place.

The full schema, with column types and constraints, is in [docs/architecture/data-model.md](../architecture/data-model.md).

Stats in M2 are **calculated from this data**, not stored, so they can never get out of sync with the collection.

## 9. Tech Stack

| Technology                     | Why                                                                              |
| ------------------------------ | -------------------------------------------------------------------------------- |
| React                          | A component-based UI, where the screen updates whenever the state changes       |
| TypeScript                     | Catches data-shape mistakes before they run, which matters with outside API data |
| Vite                           | Fast dev server, and Vitest works with the same config                           |
| Vitest + React Testing Library | Tests that use the UI the way a user would                                      |
| Node.js + Express              | A small backend that holds credentials, handles accounts, and proxies IGDB      |
| PostgreSQL                     | Relational data (users and their games) with constraints that keep it valid     |
| IGDB API                       | A large, free game database with covers, genres, and platforms                   |
| LLM API (Version 2)            | Recommendations with tool calling and streaming                                   |

## 10. Risks and Open Questions

- **M3 is the biggest milestone:** it adds the server, the database, accounts, IGDB, and hosting together. Work through it in small steps and get each piece running before starting the next.
- **Auth security:** hash passwords (never store them as plain text), protect session or token cookies, and check that every collection request only touches the logged-in user's data.
- **IGDB authentication:** IGDB needs a Twitch client ID and secret, plus an access token that expires. The server has to fetch the token and refresh it.
- **IGDB rate limits:** the free tier limits requests per second. Cancelling outdated searches as the user types, and possibly waiting until they pause, keeps requests down.
- **Hosting three parts:** the client, server, and database all have to be deployed and configured to talk to each other (CORS, cookies across domains, environment variables).
- **(Version 2) LLM cost and reliability:** limit how often recommendations can be requested, and handle slow or failed responses.
- **(Version 2) Made-up games:** the AI may suggest games that don't exist. Checking each one against IGDB catches that.
- **Open question:** sessions or JWTs for login. Decide at M3.
- **Open question:** which LLM provider to use for Version 2.
