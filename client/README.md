# MyGameFolio Client

The React front end: React, TypeScript, React Router and Vite, tested with Vitest and Testing Library. For what the app does, how to install it and how it's deployed, see the [main README](../README.md#installation).

## Scripts

Run these inside `client/`. From the repo root, `npm run dev` starts the client and server together, and `npm test` runs both test suites once.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts Vite. Requests to `/api` go to the Express server (see `vite.config.ts`) |
| `npm test` | Runs Vitest and reruns tests as you edit |
| `npm run lint` | Runs ESLint |
| `npm run build` | Type-checks with `tsc -b`, then builds into `dist/` |

## Where things live

| Folder | Contents |
| --- | --- |
| `src/pages/` | One component per route, with its page tests |
| `src/components/` | Shared components, each beside its own CSS and tests |
| `src/hooks/` | Data hooks: the collection, game search, trending games, auth forms |
| `src/lib/` | Plain functions with no React (filtering, sorting, stats, image URLs), each with its own tests |
| `src/api/` | `fetch` calls to the Express server |
| `src/auth/` | The signed-in user, shared through React context |
| `src/styles/shared.css` | Styles many pages use: page layout, buttons, focus |
| `src/index.css` | Design tokens: the Backlit colours, status colours, corner radii and fonts |
| `src/test/` | Test setup and shared fixtures |
