# MyGameFolio

An AI-powered game discovery and portfolio app built with **React**, **TypeScript**, **Node.js**, **Express**, **PostgreSQL**, the **IGDB API**, and an **LLM with tool calling and streaming**.

> 🚧 **Status:** Version 1, Phase 0: planning and design. The client is set up with Vite, React, TypeScript, and Vitest. See the [roadmap](#roadmap).
>
> **Version 1** is the foundation: a game collection, preference analytics, user accounts with PostgreSQL, and IGDB search through an Express API, deployed with a live link. **Version 2** adds the AI layer: LLM recommendations, tool calling, and streaming.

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

_Coming once the first screens are built._

<!-- ## Collection
![MyGameFolio Collection](docs/screenshots/collection.png) -->

---

# Core Features

## Game Collection (M1)

- View your game collection
- Filter by genre, platform, and play status
- Rate games from 1 to 10
- Track play status: Playing, Completed, Backlog, or Dropped

## Preference Analytics (M2)

- Stats derived from your collection, ratings, and play status
- Top-rated games
- Sorting by rating, title, or release year

## Accounts And Game Search (M3)

- Sign up, log in, and log out
- Your collection is saved in PostgreSQL and available on any device
- Logged-out visitors can browse a sample collection
- Search IGDB through the Express API
- Add search results to your collection

## AI Recommendations (M4)

- Recommendations based on your collection and ratings
- Recommended games checked against IGDB data

## Tool Calling And Streaming (M5)

- Recommendations stream in as they're generated
- Status updates while the AI uses tools (for example, "Searching IGDB…")
- Cancel a response while it's streaming

---

# Security

- IGDB (Twitch) credentials and the LLM API key are stored only on the server and never reach the browser
- The browser talks only to the Express API, never to IGDB or the LLM provider directly
- Passwords are hashed, never stored as plain text
- Collection routes only read and change the logged-in user's own games

---

# Automated Testing

- **Vitest:** unit tests for data and stat functions
- **React Testing Library:** component tests that interact with the UI the way a user would

Tests are written alongside each feature, starting at M1.

---

# Design & Architecture Process

MyGameFolio is being planned and designed before development.

## Project Outline

The [project outline](docs/planning/project-outline.md) defines the project's goals, users, scope, screens, and data.

## User Flow

The user flow maps every path through Version 1 before implementation: entry for visitors and logged-in users, sign-up and login, collection actions, search, and stats. It also covers the states that are easy to miss, such as loading, failed saves, expired sessions, and unknown URLs. Version 2's recommendations flow is shown dashed.

<details>
<summary><strong>View the user flow (6 sections)</strong></summary>

**Key:** green = start, blue = screen, yellow = decision, gray = state or message, red = error, dashed box = go to another section.

### 1. Entry

![User Flow: Entry](docs/design/user-flow/1-entry.png)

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

<details>
<summary><strong>View the wireframes (5 screens)</strong></summary>

### Collection (Home)

![Low-Fidelity Collection](docs/design/low-fi/1-collection.png)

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

_In progress._

## Architecture

_Planned for M3, when the client, server, PostgreSQL, and IGDB are connected. M3 also adds the database diagram (ERD)._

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
| Frontend           | React, TypeScript, Vite                      |
| Backend            | Node.js, Express, TypeScript (planned)       |
| Database           | PostgreSQL (planned)                         |
| External API       | IGDB (planned)                               |
| AI                 | LLM with tool calling and streaming (planned) |
| Testing            | Vitest, React Testing Library                |
| Linting            | ESLint, typescript-eslint                    |
| Package Management | npm                                          |
| Version Control    | Git & GitHub                                 |

---

# Project Structure

```text
MyGameFolio/
├── client/          # React + TypeScript app (Vite)
│   └── src/
│       └── test/    # Test setup and tests
├── server/          # Express API (planned, M3)
└── docs/
    ├── planning/    # Project outline and roadmap
    ├── design/      # User flow and wireframes
    └── architecture/
```

---

# Roadmap

The full step-by-step checklist is in [docs/planning/roadmap.md](docs/planning/roadmap.md).

Version 1 comes first because the AI depends on it: the LLM API key has to stay on a server, and Version 1 is where the server gets built.

## 🚧 Version 1: Foundation

### 🚧 Phase 0: Planning and Design

- [x] Client scaffold (Vite, React, TypeScript, Vitest)
- [x] Project outline
- [x] User flow
- [x] Low-fidelity wireframes
- [ ] High-fidelity mockups

### M1: Game Collection

- [ ] Collection list from static data
- [ ] Filtering
- [ ] Rating with immutable state updates

### M2: Preference Analytics

- [ ] Derived stats, grouping, and sorting

### M3: Server, Accounts, And Game Search

- [ ] Express server with PostgreSQL
- [ ] Sign up, log in, and log out
- [ ] Collections saved per user
- [ ] Backend proxy for IGDB
- [ ] Search with loading, error, and cancellation handling
- [ ] Deploy Version 1 with a live link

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

- Node.js 22+
- npm

## 1. Clone the Repository

```bash
git clone https://github.com/bryanarius/MyGameFolio.git
cd MyGameFolio
```

## 2. Install Client Dependencies

```bash
cd client
npm install
```

## 3. Start the Development Server

```bash
npm run dev
```

---

# Running Tests

```bash
cd client
npm test
```

---

# Lessons Learned

_Added as the project progresses._

---

# Acknowledgements

Game data will be provided by **IGDB**.

https://www.igdb.com/

MyGameFolio is an educational portfolio project and is not affiliated with or endorsed by IGDB, Twitch, or any game publisher.
