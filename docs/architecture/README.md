# Architecture

These diagrams describe the **planned** Version 1 architecture. Today only the React client is scaffolded. The server and database arrive in M3.

## System Architecture

![MyGameFolio System Architecture](mygamefolio-system.svg)

The same flow as a Mermaid diagram, which GitHub draws directly:

```mermaid
flowchart TB
    U["Browser / player"] --> C["client/: React + TypeScript + Vite"]
    C -->|"HTTPS / JSON · M3"| A["server/: Node.js + Express + TypeScript"]
    A --> R["Routes + Controllers"]
    R --> S["Application services"]
    S --> D["SQL / repositories"]
    D --> PG[(PostgreSQL)]
    S --> I["IGDB adapter · server credentials"]
    I --> G["IGDB API"]
```

**How a request moves:** the browser only ever talks to the Express API. Routes and controllers handle the HTTP side, services hold the rules (who owns which collection, how IGDB data maps to games), and repositories run parameterized SQL against PostgreSQL. The IGDB adapter is the only code that talks to IGDB, and it keeps the Twitch credentials and access token on the server.

In M1–M2 the client works alone with sample data; the server side arrives in M3. Version 2's AI features aren't drawn here. See the [roadmap](../planning/roadmap.md) for what each milestone includes.

## Database (ERD)

![MyGameFolio ERD](mygamefolio-erd.svg)

The schema is normalized for the Version 1 features: one shared `games` table cached from IGDB, with genres and platforms in their own tables, and one `collection_entries` row per user and game. Reviews, a wishlist, and AI tables are deliberately left out of Version 1. See [data-model.md](data-model.md) for the tables and constraints, and [decisions.md](decisions.md) for what's decided and what's still open.

## Files

| File | Purpose |
| --- | --- |
| `mygamefolio-system.svg` / `.png` | System architecture diagram |
| `mygamefolio-erd.svg` | Database ERD |
| `*.dot` | Editable Graphviz source for both diagrams |
| `data-model.md` | Tables, columns, constraints, and relationships |
| `decisions.md` | Decided, proposed, and still-open architecture choices |

To regenerate a diagram after editing its `.dot` file, run Graphviz:

```bash
dot -Tsvg mygamefolio-erd.dot -o mygamefolio-erd.svg
```

Or paste the `.dot` file into an online Graphviz viewer and download the SVG.
