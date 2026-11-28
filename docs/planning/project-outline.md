# MyGameFolio: Project Outline

<!-- DRAFT. Lines marked "> **Decision:**" need your call. Delete each marker once you've decided. -->

## 1. Overview

MyGameFolio is a web app for keeping track of the games you've played. You build a collection, rate each game, and see what your ratings say about your taste. Later, an AI recommends what to play next based on that collection.

It replaces scattered notes, spreadsheets, and memory with one place that understands what you like.

## 2. Target User

Players who play a lot of games across platforms and want one place to track and rate them.

- **Today they use:** notes apps, spreadsheets, store libraries split across Steam, PlayStation, Nintendo, and Xbox, or nothing at all.
- **What's annoying about that:** no single view of everything they've played, no easy way to see patterns in what they enjoy, and recommendations based on store sales instead of their own taste.

## 3. Goals

**For users:**

- Build a game collection and rate each game
- Filter and sort the collection
- See stats about their taste (favorite genres, average ratings)
- Find any game through search and add it to the collection
- (Version 2) Get recommendations grounded in their own collection

**As a portfolio project, it shows:**

- React + TypeScript component design and immutable state updates
- Derived state and data transformation (grouping, counting, sorting)
- An Express backend that keeps third-party credentials off the client
- Async data fetching with loading states, error handling, and cancellation
- (Version 2) An AI application front end: LLM tool calling, streamed responses, and tool status UI
- Tests written alongside features, and a deployed app

## 4. Features by Milestone

The project ships in two versions. **Version 1 (M1–M3)** is the foundation and is the MVP. **Version 2 (M4–M6)** adds the AI layer.

### Version 1: Foundation (MVP)

#### M1: Game Collection

- **MVP:** View the collection as a list of games, starting from built-in sample data
- **MVP:** Filter by genre and platform
- **MVP:** Rate a game from 1 to 10, or leave it unrated
- **MVP:** Play status for each game: Playing, Completed, Backlog, or Dropped, with a status filter
- **Stretch:** Remove a game from the collection
- **Stretch:** Personal notes on a game

> **Decision:** Rating scale: 1–10, or 1–5 stars? Is play status in the MVP or a stretch goal?

#### M2: Preference Analytics

- **MVP:** Stats: total games, average rating, and games per genre and per platform
- **MVP:** Top-rated games
- **MVP:** Sort the collection by rating, title, or release year
- **Stretch:** Charts for the stats

#### M3: Game Search (Express API + IGDB)

- **MVP:** Search IGDB by title through the Express API
- **MVP:** Search results with cover art, release year, genres, and platforms
- **MVP:** Add a search result to the collection
- **MVP:** Loading and error states. Typing a new search cancels the previous request.
- **MVP:** The collection is saved between visits
- **MVP:** Deployed with a live link
- **Stretch:** Game detail view

> **Decision:** Where is the collection saved? Recommended: browser storage (localStorage) for Version 1. It needs no accounts or database, and it keeps the deployment simple.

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
- **User accounts and login.** Accounts add authentication, sessions, and a database. That's a lot of work that doesn't help the core experience in Version 1. The collection is saved in the browser instead.
- **A database.** Not needed without accounts. It could come back in a later version if accounts are added.
- **Social features** (sharing, following, comments). They aren't part of the core idea of a personal collection.
- **Mobile app.** The web app will be responsive, so it works on a phone browser.
- **Importing from Steam, PlayStation, or other stores.** Every store has a different API and its own auth. Possibly a future stretch goal.

> **Decision:** Agree with each of these? Add anything else you're skipping.

## 6. User Stories

1. As a player, I want to see all my games in one list so that I know what I've played.
2. As a player, I want to rate a game so that I remember how much I liked it.
3. As a player, I want to filter by genre, platform, or status so that I can find games quickly.
4. As a player, I want to see stats about my collection so that I understand my taste.
5. As a player, I want to sort my collection by rating so that I can see my favorites.
6. As a player, I want to search for any game and add it so that my collection isn't limited to sample data.
7. As a player, I want my collection to still be there when I come back so that I don't lose my ratings.
8. (Version 2) As a player, I want recommendations based on my collection so that I find games I'll actually enjoy.
9. (Version 2) As a player, I want to see what the AI is doing while it works so that I trust its suggestions.

## 7. Pages / Screens

**Version 1**

1. **Collection:** the game list, filters, sort, a rating control, and status on each game. This is the home screen.
2. **Stats:** stats about your taste and the top-rated games.
3. **Search:** a search box and results, each with an "Add to collection" button.

Shared: a header with navigation between the three screens. Empty state: a new collection shows sample data or a prompt to search.

**Version 2**

4. **Recommendations:** a "Recommend games" button, streamed results with reasons, tool status messages, and a cancel button.

> **Decision:** Separate pages, or one page with tabs? Should a new user start with sample data or an empty collection?

## 8. Data

What the app stores about each game in a collection:

| Field                  | Required?                 | Comes from                    |
| ---------------------- | ------------------------- | ----------------------------- |
| ID                     | Yes                       | IGDB (sample data in M1)      |
| Title                  | Yes                       | IGDB                          |
| Cover image            | No (some games lack one)  | IGDB                          |
| Release year           | No (unreleased games)     | IGDB                          |
| Genres                 | Yes (can be an empty list) | IGDB                         |
| Platforms              | Yes (can be an empty list) | IGDB                         |
| Rating                 | No (unrated is allowed)   | The user                      |
| Play status            | Yes                       | The user (defaults to Backlog) |
| Date added             | Yes                       | The app                       |

Stats in M2 are **calculated from this data**, not stored, so they can never get out of sync with the collection.

## 9. Tech Stack

| Technology                    | Why                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------------- |
| React                         | A component-based UI, where the screen updates whenever the state changes            |
| TypeScript                    | Catches data-shape mistakes before they run, which matters with outside API data      |
| Vite                          | Fast dev server, and Vitest works with the same config                                |
| Vitest + React Testing Library | Tests that use the UI the way a user would                                           |
| Node.js + Express             | A small backend that holds API credentials and proxies IGDB                          |
| IGDB API                      | A large, free game database with covers, genres, and platforms                        |
| localStorage                  | Saves the collection without accounts or a database (Version 1)                       |
| LLM API (Version 2)           | Recommendations with tool calling and streaming                                        |

## 10. Risks and Open Questions

- **IGDB authentication:** IGDB needs a Twitch client ID and secret, plus an access token that expires. The server has to fetch the token and refresh it.
- **IGDB rate limits:** the free tier limits requests per second. Cancelling outdated searches as the user types, and possibly waiting until they pause, keeps requests down.
- **Hosting two parts:** the client and server have to be deployed and configured to talk to each other (CORS, environment variables).
- **Browser storage limits:** data stays in one browser on one device, and clearing site data erases it. This is acceptable for Version 1, and it's a reason to consider accounts later.
- **(Version 2) LLM cost and reliability:** limit how often recommendations can be requested, and handle slow or failed responses.
- **(Version 2) Made-up games:** the AI may suggest games that don't exist. Checking each one against IGDB catches that.
- **Open question:** which LLM provider to use for Version 2.
