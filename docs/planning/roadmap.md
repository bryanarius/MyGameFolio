# MyGameFolio Roadmap

Small steps, each about one 30–60 minute session. The phases are an order, not a schedule.
Check off a box when its commit is done.

- **Version 1, the foundation (Phase 0 + M1–M3):** a game collection with ratings and play status, stats about your taste, user accounts with collections saved in PostgreSQL, and search across a real game database through an Express API, deployed with a live link.
- **Version 2, Backlit and the AI layer (M4–M6):** the Backlit redesign, LLM recommendations grounded in your collection, tool calling, streamed responses, and deployment. The Backlit pages are done; M4 is next.

Version 1 comes first because the AI depends on it: the LLM API key has to stay on a server, and M3 is where the server gets built.

---

# Version 1: Foundation

## Phase 0: Planning and Design
- [x] Fill in the project outline, sections 1–7 (overview, users, goals, features, scope, stories, screens)
- [x] Fill in the project outline, sections 8–10 (data, tech stack, risks)
- [x] Decide on persistence (decided: PostgreSQL with user accounts, at M3)
- [x] User flow in Excalidraw (`docs/design/user-flow.excalidraw` + PNG)
- [x] Low-fi wireframes for each screen in the flow (`docs/design/low-fi/`)
- [x] High-fi mockups for each screen (`docs/design/high-fi/`, full file in Figma)
- [x] Draft system architecture diagram and ERD (`docs/architecture/`)
- [x] Update the README with the overview, stack, and a link to the docs

## M1: Game Collection
- [x] `Game` type and static collection data
- [x] Render the collection as a list
- [x] Component test: the list renders every game
- [x] Filter the collection by genre, platform, and play status
- [x] Rate a game from 1 to 10 with an immutable state update
- [x] Set a game's play status (Playing, Completed, Backlog, Dropped)
- [x] Tests for filtering, rating, and play status
- [x] Deploy the client to a static host and add the live link to the README

## M2: Preference Analytics
- [x] Derive stats from the collection (counts, averages, top rated)
- [x] Unit tests for the stat functions
- [x] Analytics view that shows the stats (Gaming DNA page, with React Router)
- [x] Sort the collection

## M3: Server, Accounts, and Game Search (Express + PostgreSQL + IGDB)

**Server and database**
- [x] Scaffold `server/` (Express + TypeScript + Vitest)
- [x] Review the draft ERD against the real IGDB data and update it (`docs/architecture/`)
- [x] Connect to PostgreSQL and create the tables (Neon, through `npm run migrate`)
- [x] Create a Neon `development` branch and point `server/.env` at it, so local testing never touches live accounts
- [x] Decide on sessions or JWTs, and write down why (decided: sessions in PostgreSQL; see `docs/architecture/decisions.md`)

**Continuous integration**
- [x] GitHub Actions runs lint, type checks, tests, and the client build on every push and pull request (`.github/workflows/ci.yml`)
- [x] The README shows a CI badge
- [x] Render deploys only after CI passes (Auto-Deploy setting on both services)

**Accounts**
- [x] Sign-up route with password hashing and validation
- [x] Log-in and log-out routes
- [x] `GET /api/auth/me` route, so the client knows who's logged in
- [x] "Who's logged in" middleware for protected routes (`requireUser`), plus a CSRF check on changing requests (`Sec-Fetch-Site`)
- [x] Sign-up and log-in pages, and Log out in the header
- [x] Tests for the auth routes

**Collection on the server**
- [x] Collection routes (list, add, update rating and status, remove), limited to the logged-in user's games
- [x] Load and save the collection from the client instead of sample data
- [x] Logged-out visitors see the sample collection
- [x] A Remove button on each collection card, with a confirm step
- [x] Give the tests their own small fixtures instead of importing `sampleCollection`, so editing the demo data can't break tests

**IGDB search**
- [x] Keep the Twitch credentials in env vars and fetch an IGDB access token
- [x] Game search route that proxies IGDB
- [x] Error handling for the route (bad input, IGDB down, rate limits)
- [x] Search UI with loading and error states
- [x] Cancel stale searches with AbortController
- [x] Add a search result to the collection
- [x] Rank results by exact title match, then popularity (IGDB ranks by text match only), and page through them 20 at a time

**Ship it**
- [x] Update the architecture diagram to match what was built (`docs/architecture/`)
- [x] Add `DATABASE_URL` (the main Neon branch) to the server's environment in Render, then run the migrations against it
- [x] Deploy Version 1: client, server, and database, with credentials set as environment variables on the host
- [x] Add the live link to the README
- [x] Keep a cold start friendly: the landing page doesn't wait for the server, a slow load explains that the server is waking up, and signed-out visitors see a banner saying the sample collection isn't saved

## Designed Pages

Screens from the Figma high-fidelity designs that aren't built yet, chosen for what they add to the app and to interviews. The images are in `docs/design/high-fi/`.

- [x] Game details page at `/games/:id`, with a server route that looks the game up on IGDB, a "Your game" panel to add it or set its status and rating, and every game card linking to it ([design](../design/high-fi/19-game-details.png))
- [x] Game details: screenshots in a grid with a full-size viewer (arrow keys, Escape), and videos that load YouTube's player only when you press play
- [ ] Game details: developer and publisher (IGDB's `involved_companies`)
- [ ] Game details: time to beat from IGDB's `game_time_to_beats` endpoint (`where game_id = …`), shown only when there's data. It returns `hastily`, `normally`, and `completely` in seconds plus `count`, the number of players who reported; the Backlit design shows them as Rushed, Normal, and Completionist in whole hours, with "From 19 players on IGDB". HowLongToBeat has no official API, and scraping it breaks often and goes against its terms
- [x] Discover matches its design ([design 3](../design/high-fi/3-discover.png), [mobile](../design/high-fi/26-discover-mobile.png)): a grid of cover cards; opens on trending games; a Filters sidebar (genre, platforms) and Sort (best match, trending, most popular, newest, highest rated), sent to IGDB by the server so they work across every page; browsing pages through every IGDB game with `offset` and `/games/count` (searches keep a 200-match pool for ranking); on phones the filters fold behind a button
- [x] Edit Game modal for status, rating, and personal notes, saved in one request; a real `<dialog>`, so focus stays inside, Escape closes it, and focus returns to the Edit button ([design](../design/high-fi/5-edit-game.png))
- [x] Landing page hero for logged-out visitors at `/`, with a featured carousel; the collection moved to `/collection` ([design](../design/high-fi/10-landing-hero.png))
- [x] Landing page: Trending Right Now from IGDB, a closing call to action, and a footer on every page ([designs 11 and 15](../design/high-fi/11-landing-trending.png))
- Replaced, not built: the landing page feature sections "Your games, your journey" and "Gaming DNA" ([designs 12–13](../design/high-fi/12-landing-your-journey.png)). The Backlit landing page (below) has one section showing collection cards and genre bars instead. "Personalized discovery" ([design 14](../design/high-fi/14-landing-discovery.png)) is picked up in M4
- [x] Retired status for games with no ending, and a completion rate that leaves them out ([decision](../architecture/decisions.md#retired-for-games-with-no-ending))
- [x] Header (folds into a menu), My Collection, and Discover laid out for phones ([design](../design/high-fi/26-discover-mobile.png))
- [x] Check the remaining pages at phone width (390 px): Gaming DNA and sign-in and sign-up (the landing and game details pages were checked as they were built). Form fields are at least 16px on touch screens, so iPhone Safari doesn't zoom in when one is tapped

## Backlit Groundwork

The shared pieces every Backlit page uses. The designs, palette, and reasons are in [docs/design/v2](../design/v2/README.md); the editable source is the V2 · Backlit page in Figma.

- [x] The Archivo font and a `--display` token, and the Backlit colour tokens including the five status colours
- [x] Four corner radius tokens instead of 10 different values
- [x] Header restyled: nav beside the logo, sentence case, no "coming soon" item, Sign in as plain text
- [x] Header account button: the avatar opens a small menu with the display name and Log out (Profile joins it later), replacing the name-and-Log-out pill

---

# Version 2: Backlit and the AI Layer

**Order changed again (the user's decision, 1 Jan 2027): the Backlit pages before M4.** On 31 Dec 2026 M4 was put first, because the project is sold as AI-powered. Once the landing page was rebuilt, the rest of the site looked unfinished beside it, so the user chose to finish the redesign and ship it in one push. M4 is next, then Profile, emails, Google sign-in, M5 and M6.

## Backlit Pages (done, 1 Jan 2027)

Build the rest of the Backlit design one page at a time, each a small step with its tests updated.

- [x] Game details: full-width blurred screenshot backdrop behind the cover and title, "Not rated" instead of a dash, details stacked as label over value on phones. `GameDetailsPage.test.tsx` expects the old meta text ('Platform · Indie') and must change with it. Also built: screenshots as one large and two narrow, Play trailer in a dialog, a Videos row for games with two or more videos (not in Figma yet), and editing through the Edit modal instead of the "Your game" panel
- [x] My collection: the cover wall (status strip on each cover, rating on the art), status chips with counts replacing both the stat tiles and the tabs, and the dropdowns moved off the cards into the Edit modal. Genre and Platform stayed, behind a Filters button (not in Figma yet); the cover opens the Edit modal, which now holds Remove
- [x] Landing: trending games' screenshots as the hero (crossfading every 7 seconds, with a pause button) and an "On screen: …" link to the game showing, Trending now as cover tiles, a section showing collection cards and genre bars, and one closing call to action. The carousel is gone, and the footer is one row with an IGDB credit
- [x] Discover: an Add / In collection button on every result, and on phones a filters sheet whose button says how many games it will show ("Show 68 games"). Platform allows several choices, as in the design
- [x] Gaming DNA: a summary sentence built from the stats ("You mostly play action and adventure games on PS5…") in a small tested function that handles one game, no ratings, and ties; a status bar in the status colours; one-colour genre and platform bars; the top-rated games as cover cards
- [x] Sign up and sign in: the cover-wall panel, and a shared text field matching the Figma component. The wall shows 20 different trending games (never the same one twice) rolling like film, with a pause button and a still wall for reduced motion
- [x] Edit Game modal restyled to match (it has no V2 design; follow the text field and buttons): status chips in their status colours, rating chips, and a bottom sheet on phones
- [x] Cleanup: the `--accent` alias removed, long game titles sized down on the details page
- [x] Line the header logo up with the page content: the logo sat at x=80 on a 1440px screen and pages started at x=105. Pages now use the design's 1280px width, and `--page-width` and `--page-gutter` set it everywhere
- [ ] Bring Figma up to date with what was built but isn't designed yet: the Videos row, the Filters button on My collection, "Browse all games", the now-showing card, the Discover filters sheet, the rolling cover wall and the Edit modal
- [x] Retake the v2 screenshots in `docs/screenshots/v2` once the finished redesign is live
- [ ] Before using game art in marketing for a paid product, check IGDB's terms and publishers' rules

## M4: LLM Recommendations (next)

Recommendations grounded in the signed-in user's collection, built in the Backlit style from the start with the shared tokens. No streaming yet: that's M5.

- [ ] Decide the LLM provider and model and record why in [decisions.md](../architecture/decisions.md): cost per request, a free tier or spending cap, and support for the streaming and tool calling M5 needs. The API key goes in `server/.env` and Render, never in git
- [ ] `buildRecommendationPrompt` on the server: turns a collection into a short prompt (top-rated games, favourite genres and platforms, what was dropped) and asks for a fixed JSON shape: a title and a one-sentence reason for each game. Tests for an empty collection, one game, and games with no ratings
- [ ] `POST /api/recommendations` behind `requireUser`: reads the collection from the database, not the request body, so the client can't put its own text into the prompt; calls the LLM; checks the reply's shape before using it. Route tests with the LLM faked, including a malformed reply and a timeout
- [ ] Check each recommended title against IGDB, so every result links to a real game; drop titles it can't find and games already in the collection
- [ ] A per-user limit on the route (a few requests an hour), so nobody can run up the API bill
- [ ] "Recommend games" on My collection: loading, error and empty-collection states, and results as cover cards that open the game details page. Signed-out visitors see a sign-up prompt instead, since the sample collection has no account to limit
- [ ] Decide whether the Backlit landing page shows recommendations, as Version 1's "Personalized discovery" design did, and where. It isn't in the Backlit design yet, so it would be designed in Figma first

## Profile Page (after the Backlit pages)

A page at `/profile`, reached from the account button in the header, where a signed-in user sees their collection at a glance and manages their account. Designed in Figma (V2 · Backlit page, Profile section).

- [ ] `GET /api/auth/me` also returns `createdAt`, for "Joined December 2026"
- [ ] `PATCH /api/auth/me` changes the display name, with the same rules as sign-up (trimmed, 1–50 characters) and `updated_at` set
- [ ] `POST /api/auth/password` changes the password: checks the current password first, applies the 8-character minimum, stores a new hash, and signs out the user's other sessions so a stolen session stops working
- [ ] `DELETE /api/auth/me` deletes the account after checking the password again. The database removes the collection and sessions with it (`ON DELETE CASCADE` in migrations 001 and 002), then the cookie is cleared
- [ ] Profile page: banner from the user's own covers, name and join date, a collection summary (games, average rating, playing now, top-rated covers), and account settings (display name, email shown read-only, change password, sign out, delete account)
- [ ] Delete account asks for confirmation in a `<dialog>` with the password, and says plainly what will be removed
- [ ] Route tests for each change (wrong current password, other sessions ended, rows gone after delete) and page tests for the forms
- [ ] Changing the email waits for Verify Emails below, since a new address must be verified before it can be used to sign in

## Verify Emails (after the Profile Page)
The sign-up form already checks an email's format. Verifying proves the address is real and belongs to the person signing up.
- [ ] An email service with a free tier (Resend or Postmark), sending from the mygamefolio.com domain: SPF and DKIM records added in Porkbun's DNS, so messages don't land in spam. The API key goes in Render, never in git
- [ ] Migration: `users.email_verified_at` (null until verified), and an `email_verifications` table holding a SHA-256 hash of each token (like sessions), its user, and an expiry of about 24 hours
- [ ] Sign-up sends a link to `/verify-email?token=…`; the server checks the hash and expiry, sets `email_verified_at`, and deletes the token so it works once
- [ ] Decide what an unverified account can do (suggested: everything, with a banner and a "Resend email" button, limited to a few a hour; blocking the app until they click would make the free server's cold start even more painful)
- [ ] Tests with the email service faked

## Sign In With Google (after Verify Emails)
Google only confirms who the person is; the app then creates its own session, the same as a password sign-in. No Passport or Auth0.
- [ ] Google Cloud project: consent screen and a web client ID, with redirect URIs for localhost and mygamefolio.com (`/api/auth/google/callback`, through the `/api` rewrite). `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` go in `server/.env` and Render, never in git
- [ ] Migration 004: `password_hash` becomes nullable, and users get a unique `google_sub`. Password sign-in refuses accounts with no password
- [ ] `GET /api/auth/google`: redirect to Google with `state` and a PKCE challenge, kept in a short-lived HttpOnly `SameSite=Lax` cookie (not `Strict`, or it isn't sent when Google redirects back)
- [ ] `GET /api/auth/google/callback`: check `state`, swap the code for tokens on the server, verify the ID token with a library (signature, `aud`, issuer, expiry), find or create the user by `sub` (not email, which can change), start a session, and redirect to `/collection`
- [ ] An existing password account with the same email isn't linked automatically: the sign-in is refused with "Sign in with your password", so nobody can take over an account with a Google account using someone else's address. Once emails are verified, linking becomes safe when both sides are verified (Google's `email_verified` and the account's `email_verified_at`). A Google sign-up counts as verified already
- [ ] "Continue with Google" on the sign-in and sign-up pages, with tests for the routes (Google's token endpoint faked)
- [ ] Publish the consent screen before linking it from the live site (in Testing mode, only listed test users can sign in)

## M5: Tool Calling + Streaming (after Sign In With Google)
- [ ] Stream the LLM response to the client
- [ ] Give the model a tool (for example, IGDB search)
- [ ] Tool status UI ("Searching IGDB…")
- [ ] Cancel a response while it's streaming

## M6: Testing, Deployment, Architecture
- [ ] Fill test gaps across the client and server
- [ ] End-to-end test of the main user flow
- [ ] Deploy Version 2 and confirm the LLM API key is set only on the server
- [ ] Final architecture diagram and README with screenshots

---

# Ideas for Later

- **An AI-written Gaming DNA summary,** in M4: the LLM could replace the rule-based summary sentence with a short write-up of the user's taste, grounded in the same stats.

- **Mobile app with React Native,** after Version 2, unless a job application calls for React Native, in which case it comes before. The AI layer matches the target jobs better, so it comes first. The app would share the Express API, the types, and the logic in `client/src/lib/`. Components, styles, and navigation would be rebuilt for mobile.
  - **Estimate:** about 30–50 hours after Version 1: Expo setup and learning, moving shared code into its own folder, accepting the session token in an `Authorization` header (stored with `expo-secure-store`), the four screens with Expo Router, then polish.
  - **Stores:** Apple costs $99 a year and has app review. Google Play costs $25 once, but new personal accounts must first run a closed test with at least 12 testers for 14 days. For a portfolio, Expo Go or TestFlight is enough to start with.
