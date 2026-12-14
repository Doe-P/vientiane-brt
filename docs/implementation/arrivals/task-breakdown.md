---
title: Task Breakdown — Arrivals at a stop
feature: arrivals
key: ARR
doc_type: task-breakdown
status: Approved            # Draft | In Review | Approved | Superseded
owner: Claude Code
approver: Doe-P
approved_in: https://github.com/Doe-P/vientiane-brt/pull/3             # PR link
updated: 2026-12-14
related: [implementation-plan.md, testing-strategy.md, architecture.md, api-mapping.md, ui-ux-spec.md, ADR-0001, ADR-0002, ADR-0003, ADR-0004, ADR-0005, ADR-0006]
---

# Task Breakdown — Arrivals at a stop

> One task = one GitHub Issue = one branch = one handoff = one PR.
> Status lives in GitHub, not here. Fill in the Issue column after G3.
> Size: **S** = one layer, up to 3 files · **M** = up to 3 layers or 8 files · **L** = more than that.
> Split every L task before G3. Questions raised while planning go to Open questions in requirements.md (`Blocks: G3`).

Paths follow ADR-0004. Frame ids are from ui-ux-spec.md (FigCraft file `design/arrivals.figcraft`).

| Task | Title | Covers | Depends on | Size | Issue |
|---|---|---|---|---|---|
| ARR-T-01 | Monorepo + API skeleton, tooling and gates | (enables all) | — | M* | #4 |
| ARR-T-02 | Web skeleton: router, theme, i18n, query client, Eden client | (enables web) | ARR-T-01 | M* | #5 |
| ARR-T-03 | DB schema and first migrations | (enables API) | ARR-T-01 | M | #6 |
| ARR-T-04 | GTFS import script + Line 1 placeholder fixtures | ARR-REQ-05/AC-2 (hours from data) | ARR-T-03 | M | #7 |
| ARR-T-05 | Shared: time, schedule slots, merge, route geometry | ARR-REQ-05/AC-1, AC-2, AC-3, ARR-REQ-18/AC-2, AC-4 | ARR-T-01 | M | #8 |
| ARR-T-06 | API network module (routes, patterns, stops, nearby) | ARR-REQ-07/AC-2, ARR-REQ-11/AC-2 | ARR-T-03, ARR-T-05 | M | #9 |
| ARR-T-07 | API live state, 5 s tick and arrivals endpoints | ARR-REQ-03/AC-1, ARR-REQ-05/AC-3, ARR-REQ-11/AC-3, ARR-REQ-15/AC-2, ARR-REQ-17/AC-1 | ARR-T-06 | M | #10 |
| ARR-T-08 | API alerts module | ARR-REQ-14/AC-1, AC-2 | ARR-T-03 | S | #11 |
| ARR-T-09 | API WebSocket hub | ARR-REQ-06/AC-1, ARR-REQ-15/AC-5 | ARR-T-07 | S | #12 |
| ARR-T-10 | Web shared components, language switch, storage | ARR-REQ-04/AC-1…4, ARR-REQ-10/AC-1…3 | ARR-T-02 | M | #13 |
| ARR-T-11 | Web data layer: queries, live socket with fallback, offline slots | ARR-REQ-06/AC-1…3, ARR-REQ-09/AC-2 | ARR-T-02, ARR-T-05, ARR-T-09 | M | #14 |
| ARR-T-12 | Web stop page and all its states | ARR-REQ-03/AC-1…3, ARR-REQ-05/AC-1, AC-2, ARR-REQ-09/AC-2, AC-3, ARR-REQ-11/AC-1…3, ARR-REQ-13/AC-1, AC-2 | ARR-T-10, ARR-T-11 | M | #15 |
| ARR-T-13 | Web live map (lines, stops, labels, buses, legend, offline) | ARR-REQ-15/AC-1, AC-2, AC-3, AC-5, AC-6, ARR-REQ-17/AC-2 | ARR-T-11 | M | #16 |
| ARR-T-14 | Web Home sheet: stop selection, nearby, picker, My stops | ARR-REQ-01/AC-1…4, ARR-REQ-02/AC-1, AC-2, ARR-REQ-07/AC-1…4, ARR-REQ-09/AC-3, ARR-REQ-13/AC-1, AC-2, ARR-REQ-15/AC-4, ARR-REQ-16/AC-1…3 | ARR-T-12, ARR-T-13 | M | #17 |
| ARR-T-15 | Web bus sheet | ARR-REQ-17/AC-1 | ARR-T-13 | S | #18 |
| ARR-T-16 | Web "Where to?" | ARR-REQ-18/AC-1…5 | ARR-T-13, ARR-T-14 | M | #19 |
| ARR-T-17 | Web route page (diagram + map tab) | ARR-REQ-08/AC-1…4, ARR-REQ-11/AC-2 | ARR-T-11, ARR-T-13 | M | #20 |
| ARR-T-18 | Web alert banner and dialog | ARR-REQ-14/AC-1, AC-2 | ARR-T-08, ARR-T-12 | S | #21 |
| ARR-T-19 | PWA: offline caching, manifest, install card | ARR-REQ-09/AC-1, ARR-REQ-12/AC-1, AC-2, ARR-REQ-15/AC-6 | ARR-T-14 | M | #22 |

\* ARR-T-01 and ARR-T-02 create more than 8 files. Most of them are config files with no logic: workspace
`package.json` files, `tsconfig`, ESLint and Prettier config, Docker Compose. Splitting them further would
leave a PR that cannot pass the gates on its own, so they stay one task each. The developer accepts this at
G3 (implementation-plan.md §4).

Responsive layout is part of each web task. Mobile under 768 px, tablet as a centred mobile column, and
desktop ≥ 1024 px as the v2 left panel + map (ARR-D-15). The task's frames include the desktop ones.

## ARR-T-01 — Monorepo + API skeleton, tooling and gates
- **Goal:** set up a Bun workspaces monorepo where the four gates run, and an API that answers
  `GET /api/v1/health`. This is the technical spec's day 1, without the VPS deploy (implementation-plan.md §3).
- **Files (expected):**
  - Root: `package.json` (workspaces, scripts `lint`, `typecheck`, `test`, `build`, `dev`), `bun.lock`
    (from `bun install`), `tsconfig.base.json`, `eslint.config.js`, `.prettierrc`, `.prettierignore`,
    `docker-compose.yml` (postgis/postgis:16 with a memory limit), `.github/workflows/ci.yml`.
  - `apps/api/`: `package.json`, `tsconfig.json`, `src/index.ts`, `src/config.ts`, `src/lib/errors.ts`,
    `src/lib/errors.test.ts`, `src/index.test.ts`.
  - `packages/shared/`: `package.json`, `tsconfig.json`, `src/index.ts`.
  - Docs: fill every `TODO(doe-init)` that this task settles in `AGENTS.md`, `CLAUDE.md`, `README.md` and
    `docs/project/*` (commands, versions, folders, baselines, `CORS_ORIGIN`).
- **Allowed by this issue:**
  - Add dependencies: elysia, @elysiajs/cors, typescript, eslint and its TypeScript/React plugins,
    prettier, @types/bun.
  - Create the tsconfig, lint and format config, the Docker Compose file and the CI workflow.
- **Patterns to copy:** none yet. Follow ADR-0003 (errors), ADR-0004 (layout), ADR-0005 (config) and
  ADR-0006 (tooling).
- **Acceptance criteria:**
  - `bun install --frozen-lockfile`, lint, typecheck, test and build all pass.
  - `GET /api/v1/health` returns 200 `{ "ok": true }`.
  - An unknown route returns 404 in the ADR-0003 body.
  - The API refuses to start when `DATABASE_URL` is missing, and the message names the variable.
  - `docker compose up db` starts PostGIS.
- **Tests required:**
  - `errors.test.ts`: each AppError maps to its status and code.
  - `index.test.ts`: health, unknown route, thrown Error → 500 `INTERNAL` with no stack in the body.
  - config: a missing env var fails.
- **Manual check:** `bun run dev` on macOS; `docker compose up db`; CI green on the PR.
- **Out of scope:** the web app (ARR-T-02), the DB schema (ARR-T-03), VPS, Caddy and deploy.

## ARR-T-02 — Web skeleton: router, theme, i18n, query client, Eden client
- **Goal:** set up a Vite React app with the providers, the theme tokens and both locales. It shows an empty
  Home at `/` and a not-found page.
- **Files (expected):**
  - `apps/web/`: `package.json`, `tsconfig.json`, `vite.config.ts` (React + PWA plugin with manifest
    only), `vitest.config.ts`, `index.html`.
  - `apps/web/src/`: `main.tsx`, `App.tsx`, `config.ts`, `styles/theme.css` (ARR-D-13 tokens and the
    Noto Sans Lao font), `lib/i18n.ts`, `lib/api.ts` (Eden client + `errorCode()`),
    `locales/{lo,en}.json` (keys from the ui-ux-spec copy table), `pages/HomePage.tsx`,
    `pages/NotFoundPage.tsx`, `lib/api.test.ts`.
- **Allowed by this issue:**
  - Add dependencies: react, react-dom, react-router, @tanstack/react-query, @elysiajs/eden, i18next,
    react-i18next, tailwindcss + @tailwindcss/vite, vite, @vitejs/plugin-react, vite-plugin-pwa,
    vitest, @testing-library/react, @testing-library/jest-dom, jsdom.
  - Create `vite.config.ts` and `vitest.config.ts`.
- **Patterns to copy:** ADR-0004 web layout; the token table in ui-ux-spec.md → "Design values".
- **Design (UI tasks):** Foundations page (tokens, type styles).
- **Acceptance criteria:**
  - Gates pass with the web workspace included.
  - Lao is the default language; `lo.json` and `en.json` hold the same keys.
  - `errorCode()` returns the API code, or `'NETWORK'` on a network failure or an unparsable body.
  - Page titles follow ui-ux-spec.md → "Page titles".
- **Tests required:** `lib/api.test.ts` (each errorCode branch); `lib/i18n.test.ts` (key parity lo/en, and
  no value contains "ETA", "GTFS" or "pattern").
- **Manual check:** `bun run dev` → `/` shows the app name in Lao; `/x` shows the not-found page.
- **Out of scope:** components (ARR-T-10), offline caching rules (ARR-T-19).

## ARR-T-03 — DB schema and first migrations
- **Goal:** create the 7 network tables from architecture.md §4 with Drizzle, including PostGIS.
- **Files (expected):**
  - `apps/api/drizzle.config.ts`.
  - `apps/api/src/db/{client,schema,types}.ts`, `src/db/types.test.ts`.
  - `apps/api/drizzle/0000_postgis.sql`, `apps/api/drizzle/0001_network.sql`.
  - `docs/diagrams/src/06-database.erd.json`: the constraints marked "added at G2". Re-render the HTML with
    Archify; never edit the HTML by hand.
- **Allowed by this issue:** add drizzle-orm and drizzle-kit; create the migrations; edit the ERD source.
- **Patterns to copy:** ADR-0001.
- **Acceptance criteria:**
  - `bun run --filter '@vientiane-brt/api' db:migrate` (the Bun.sql migrator; `drizzle-kit migrate` needs a
    driver ADR-0001 rules out) on an empty local DB creates the PostGIS extension and the 7 tables with the
    PKs, FKs, CHECKs and indexes in architecture.md §4.
  - Running it a second time does nothing.
- **Tests required:** the LineString custom type round-trips GeoJSON ↔ WKT; migration smoke test against
  the Docker DB (skipped when `DATABASE_URL` is unset).
- **Manual check:** `\d+ pattern_stops` in psql matches §4.
- **Out of scope:** the tables of `ride` (vehicles, reports, ride_sessions, pings) and data.

## ARR-T-04 — GTFS import script + Line 1 placeholder fixtures
- **Goal:** `bun run import:gtfs <folder>` loads routes, patterns (shapes), stops, pattern_stops and
  headways from GTFS files, and segment_times from `segment_times.csv`, in one transaction (ARR-D-21).
- **Files (expected):**
  - `apps/api/scripts/import-gtfs.ts`, `apps/api/src/modules/network/import.ts` (parsing and checks,
    reusable by `admin`), `src/modules/network/import.test.ts`.
  - `apps/api/fixtures/gtfs-line1/` holds placeholder Line 1 files (ARR-Q-01): both directions, about 20
    stops, headways 06:00–22:00, a stop `S99` served by no pattern, and `segment_times.csv`.
- **Allowed by this issue:** add the `import:gtfs` script to `apps/api/package.json`.
- **Acceptance criteria:**
  - Importing twice gives the same rows (replace in a transaction).
  - It rejects a pattern with no headways, an unknown stop id, and a `seq` gap, each with a clear message
    and no partial import.
  - Service hours come only from `headways` (ARR-D-19).
- **Tests required:** `import.test.ts`: parse the fixtures, then each rejection.
- **Manual check:** import into the local DB and count the rows.
- **Out of scope:** an upload UI or HTTP endpoint (feature `admin`), real survey data (ARR-Q-01), Line 2
  (ARR-D-18).

## ARR-T-05 — Shared: time, schedule slots, merge, route geometry
- **Goal:** the pure functions in architecture.md §2 (Shared rows), used by both the API and the offline web.
- **Files (expected):**
  - `packages/shared/src/{time,schedule,arrivals,route,types,constants}.ts`.
  - Tests: `time.test.ts`, `schedule.test.ts`, `arrivals.test.ts`, `route.test.ts`.
- **Patterns to copy:** api-spec.md → "Rules the web relies on" (slot k, headway per window).
- **Acceptance criteria:**
  - **ARR-REQ-05/AC-1:** slots are (k−1)·h … k·h, `eta_s` at the middle, using the headway of the window
    each slot starts in.
  - **ARR-REQ-05/AC-2:** outside service there are no slots, and `serviceWindow` gives the next start.
  - **ARR-REQ-05/AC-3:** a vehicle replaces the slot it ends before; there is no duplicate bus; the result
    is sorted by `eta_min_s`.
  - **ARR-REQ-18/AC-2, AC-4:** `directPattern(from, to)` returns the single pattern that serves `from`
    before `to`, or null. `rideSeconds` and `walkMinutes` (× 1.3 ÷ 80, rounded up) are provided.
- **Tests required:**
  - Each rule above, plus edges: a headway change inside the horizon, the last slot before 22:00, a stop
    at the first and at the last seq, midnight.
  - `hourBand` and `dayType` in UTC+7 at 23:59 UTC.
- **Out of scope:** live-vehicle ETA from segment times (ARR-T-07).

## ARR-T-06 — API network module
- **Goal:** load the network into memory and serve `GET /routes`, `/patterns/:id` (with `typical_s`,
  `typical_at`, `headways`, `service`), `/stops`, `/stops/nearby` and `/stops/:id` as in api-spec.md.
- **Files (expected):** `apps/api/src/modules/network/{index,service,schemas}.ts`, `index.test.ts`,
  `service.test.ts`, `apps/api/src/lib/schemas.ts`, a change to `apps/api/src/index.ts` (mount, load at
  start).
- **Patterns to copy:** ARR-T-01 `index.ts` and `errors.ts`; api-mapping.md request and response rows.
- **Acceptance criteria:**
  - **ARR-REQ-07/AC-2:** nearby returns the `limit` nearest stops by haversine with `distance_m`.
  - **ARR-REQ-11/AC-2:** an unknown id gives 404 `NOT_FOUND`.
  - Bad `lat`/`lon` gives 400 `VALIDATION_FAILED`.
  - Cache headers are as in api-spec.md.
  - `lat`/`lon` are never logged.
- **Tests required:**
  - Route tests: success and each documented error, for every endpoint.
  - Service tests: `typical_s` is cumulative, and is 0 at the first stop; a missing segment uses the
    default; `reloadNetwork()` swaps the network in one step.
- **Out of scope:** arrivals (ARR-T-07).

## ARR-T-07 — API live state, 5 s tick and arrivals endpoints
- **Goal:** build `apps/api/src/live/` and the arrivals module: `GET /stops/:id/arrivals`,
  `/patterns/:id/arrivals` and `/patterns/:id/vehicles`, from memory, recomputed every 5 s with a diff.
- **Files (expected):**
  - `apps/api/src/live/{state,eta,tick}.ts`, `live/eta.test.ts`, `live/tick.test.ts`.
  - `apps/api/src/modules/arrivals/{index,service,schemas}.ts`, `index.test.ts`.
- **Dev-only fake vehicle:** with `DEV_FAKE_VEHICLES=<pattern ids>` in `config.ts`, the tick moves one
  vehicle per pattern along the line at 25 km/h. It is refused at start when `NODE_ENV=production`. QA
  uses it because feature `ride` has not shipped.
- **Acceptance criteria:**
  - **ARR-REQ-03/AC-1:** up to 3 arrivals per direction.
  - **ARR-REQ-05/AC-3:** no duplicate bus.
  - **ARR-REQ-11/AC-3:** a stop with no pattern returns empty `directions`.
  - **ARR-REQ-15/AC-2:** pattern arrivals give `next` per stop.
  - **ARR-REQ-17/AC-1:** `next_stops` has at most 6 stops with ranges.
  - Freshness rules from technical spec step 6.2–6.3: live ≤ 60 s; ±1 min per 2 min up to 300 s;
    then schedule.
  - `in_service` and `service_starts_at` are correct.
- **Tests required:**
  - `eta.test.ts`: median/p90 sums with a pro-rata first segment, and each freshness band.
  - `tick.test.ts`: the diff only marks changed stops and patterns.
  - Route tests: 200 and 404 per endpoint, and the body shape.
  - With a fake clock: 22:30 gives `in_service: false`.
- **Out of scope:** the WebSocket (ARR-T-09), and writing vehicles from pings or reports (feature `ride`).

## ARR-T-08 — API alerts module
- **Goal:** `GET /alerts?route_id=` returns the active alerts, cached in memory for 60 s.
- **Files (expected):** `apps/api/src/modules/alerts/{index,service,schemas}.ts`, `index.test.ts`.
- **Acceptance criteria:**
  - **ARR-REQ-14/AC-1:** route alerts and all-route alerts are returned.
  - **ARR-REQ-14/AC-2:** ended or future alerts are excluded.
  - `Cache-Control: public, max-age=60`.
  - A DB error gives 500 `INTERNAL`.
- **Tests required:** route tests for the active, ended, future and route-filter cases, and the 500 path.
- **Out of scope:** creating alerts (feature `admin`). The local test data is inserted by SQL in the TC.

## ARR-T-09 — API WebSocket hub
- **Goal:** `/ws` with `sub` and `unsub`, a snapshot on subscribe, publishing from the tick diff, at most 10
  topics, a 30 s ping, and `pattern_arrivals` at most once per 5 s.
- **Files (expected):** `apps/api/src/ws/{index,hub}.ts`, `ws/hub.test.ts`, a change to
  `apps/api/src/index.ts`.
- **Acceptance criteria:**
  - **ARR-REQ-06/AC-1, ARR-REQ-15/AC-5:** a change is pushed in the next tick (within 5 s).
  - An 11th topic gets `TOO_MANY_SUBSCRIPTIONS`.
  - An unknown id gets `NOT_FOUND`, and a malformed message gets `VALIDATION_FAILED`.
- **Tests required:** `hub.test.ts` against a real Bun server on port 0: the snapshot, a push after a tick,
  the limit, each error and the throttle.
- **Out of scope:** the web client (ARR-T-11).

## ARR-T-10 — Web shared components, language switch, storage
- **Goal:** the Foundations components and the device storage helpers.
- **Files (expected):**
  - `apps/web/src/components/{Badge,Button,TopBar,LangSwitch,BottomSheet,Banner,Dialog,Chip}.tsx`.
  - Tests: `Badge.test.tsx`, `LangSwitch.test.tsx`.
  - `apps/web/src/lib/storage.ts`, `lib/storage.test.ts`.
- **Design (UI tasks):** Foundations page, Badge set id 78, Button set id 83, icons row id 9.
- **Acceptance criteria:**
  - **ARR-REQ-04/AC-1…4:** each badge has a colour, an icon and a word.
  - **ARR-REQ-10/AC-1…3:** Lao is the default; the switch changes the language, which persists in
    localStorage.
  - Touch targets are at least 48 px.
  - Colours and sizes come only from `theme.css`.
- **Tests required:** Badge per source and language; LangSwitch persists the choice; storage handles
  last stop, saved stops (add/remove), the language and the install dismissal, and survives corrupt JSON.
- **Out of scope:** feature components.

## ARR-T-11 — Web data layer: queries, live socket with fallback, offline slots
- **Goal:** `features/arrivals/queries.ts` (one hook per endpoint) and `lib/ws.ts`:
  - one socket, with a refcount per topic;
  - socket data is written into the query cache;
  - after 2 missed pings or a close, queries poll every 20 s;
  - reconnects with back-off from 1 s to 30 s;
  - refetches when the page becomes visible.
  When offline, it falls back to `scheduleSlots()` from the cached pattern.
- **Files (expected):** `apps/web/src/features/arrivals/queries.ts`, `lib/ws.ts`, `lib/ws.test.ts`,
  `lib/offline.ts`, `lib/offline.test.ts`, `features/arrivals/queries.test.ts`.
- **Acceptance criteria:**
  - **ARR-REQ-06/AC-1:** a socket message updates the hook data.
  - **ARR-REQ-06/AC-2:** polling every 20 s with no error UI; `stale` turns true after 2 min.
  - **ARR-REQ-06/AC-3:** the hook refetches on `visibilitychange`.
  - **ARR-REQ-09/AC-2:** offline arrivals equal `scheduleSlots(cached headways)`.
- **Tests required:** `ws.test.ts` with a mock WebSocket and fake timers (each item above, refcount,
  back-off); `offline.test.ts`.
- **Out of scope:** UI.

## ARR-T-12 — Web stop page and all its states
- **Goal:** `/stop/:id`, with `StopDetails` reused by the expanded sheet, in every state in ui-ux-spec.md:
  - loading, success, stale;
  - offline, error;
  - closed, no route, not found;
  - saved.
- **Files (expected):**
  - `apps/web/src/pages/StopPage.tsx`, `StopPage.test.tsx`.
  - `apps/web/src/features/arrivals/{StopDetails,DirectionCard,ArrivalRow}.tsx`.
  - Tests: `ArrivalRow.test.tsx`, `StopDetails.test.tsx`.
- **Design (UI tasks):** frames 3075, 3109, 3211, 3316, 3428, 3456, 3486, 3746, 3848, plus 6464 (v2
  stop) and 6973 (desktop). The schedule note is shown once per card (ARR-D-12).
- **Acceptance criteria:**
  - ARR-REQ-03/AC-1…3.
  - ARR-REQ-05/AC-1, AC-2 (UI).
  - ARR-REQ-09/AC-2, AC-3.
  - ARR-REQ-11/AC-1…3.
  - ARR-REQ-13/AC-1, AC-2 (Save / Saved).
- **Tests required:**
  - ArrivalRow: text per ARR-D-12 for each source and edge (59 s, 60 s, first and later slot).
  - StopDetails: each state renders its keys; Try again refetches.
- **Manual check:** Chrome Android ~375 px, Safari iOS, desktop 1440 px; Lao at 200% text size.
- **Out of scope:** the alert banner (ARR-T-18).

## ARR-T-13 — Web live map
- **Goal:** `LiveMap` with MapLibre and OpenFreeMap tiles: lines in their colour, stop circles, labels
  from pattern arrivals, bus markers, a legend, the user dot, and the offline plain background.
- **Files (expected):** `apps/web/src/features/arrivals/{LiveMap,mapLayers,MapLegend}.tsx`,
  `mapLayers.test.ts`, `LiveMap.test.tsx`, `MapLegend.test.tsx`.
- **Allowed by this issue:** add the dependency maplibre-gl.
- **Design (UI tasks):** frames 6132, 6227, 6356, 6877 (offline), 6973 (desktop).
- **Acceptance criteria:**
  - ARR-REQ-15/AC-1, AC-2, AC-3, AC-5, AC-6.
  - ARR-REQ-17/AC-2: there are no schedule markers.
  - A tap on a stop calls `onSelectStop`; a tap on a bus calls `onSelectBus`.
- **Tests required:** `mapLayers.test.ts` (GeoJSON built from the data, label text per source, no
  schedule features); LiveMap with maplibre mocked.
- **Manual check:** pan and zoom on a phone; labels readable; 60 fps is not required.
- **Out of scope:** the sheet contents (ARR-T-14/15/16).

## ARR-T-14 — Web Home sheet: stop selection, nearby, picker, My stops
- **Goal:** Home: the map plus a bottom sheet (desktop: a left panel). It covers:
  - selecting a stop: last-used, then nearest, then none;
  - the location reason;
  - the nearby list;
  - the stop picker with search;
  - the "My stops" chips;
  - tap a stop, expand to `/stop/:id`, close.
- **Files (expected):**
  - `apps/web/src/pages/HomePage.tsx`.
  - `apps/web/src/features/arrivals/{StopSheet,StopPicker,LocationReason,MyStopsChips,useSelectedStop}.tsx`.
  - Tests: `useSelectedStop.test.ts`, `StopSheet.test.tsx`, `StopPicker.test.tsx`.
- **Design (UI tasks):** frames 6132, 6227, 6356, 6464; picker 2949, 3011, 3045; location 2448, 2525;
  desktop 6973.
- **Acceptance criteria:**
  - ARR-REQ-01/AC-1…4.
  - ARR-REQ-02/AC-1, AC-2.
  - ARR-REQ-07/AC-1…4.
  - ARR-REQ-09/AC-3.
  - ARR-REQ-13 (chips).
  - ARR-REQ-15/AC-4.
  - ARR-REQ-16/AC-1…3.
- **Tests required:**
  - The selection priority rules.
  - The picker search in Lao and English, and the no-results case.
  - Location denied keeps the list usable.
  - Close restores the previous selection.
- **Out of scope:** "Where to?" (ARR-T-16), the bus sheet (ARR-T-15).

## ARR-T-15 — Web bus sheet
- **Goal:** tapping a bus shows its line, headsign, badge with the data age, and its next stops with ranges.
- **Files (expected):** `apps/web/src/features/arrivals/BusSheet.tsx`, `BusSheet.test.tsx`, a change to
  `HomePage.tsx`.
- **Design (UI tasks):** frame 6592.
- **Acceptance criteria:** ARR-REQ-17/AC-1.
- **Tests required:** renders the `next_stops`; the age text; an empty list after the last stop.
- **Out of scope:** —

## ARR-T-16 — Web "Where to?"
- **Goal:** search for a destination, pick a start (the nearest by default), and show the three-step result
  with a total, the map highlight, or the "no direct line" state.
- **Files (expected):** `apps/web/src/features/arrivals/{WhereTo,TripResult,useTrip}.tsx`,
  `WhereTo.test.tsx`, `useTrip.test.ts`, a change to `LiveMap.tsx` (highlight layer).
- **Design (UI tasks):** frames 6701, 7206, 6828, 7125 (desktop).
- **Acceptance criteria:** ARR-REQ-18/AC-1…5.
- **Tests required:**
  - `useTrip`: a direct pattern, none, the ride minutes from `typical_s`, the walk minutes, the total.
  - WhereTo: search in both languages; with location off the start is "Choose a stop".
- **Out of scope:** transfers (ARR-D-11).

## ARR-T-17 — Web route page
- **Goal:** `/route/:id`: the vertical diagram with a direction toggle, live vehicles between stops, a map
  tab, tap a stop to open it, and not found.
- **Files (expected):** `apps/web/src/pages/RoutePage.tsx`,
  `apps/web/src/features/arrivals/{RouteDiagram,DirectionToggle}.tsx`, `RoutePage.test.tsx`,
  `RouteDiagram.test.tsx`.
- **Design (UI tasks):** frames 3873, 3934, 4941 (desktop, layout per ARR-D-15).
- **Acceptance criteria:** ARR-REQ-08/AC-1…4; ARR-REQ-11/AC-2 with `arrivals.route.notFound.*`.
- **Tests required:** vehicle position between the right stops by `dist_m`; no schedule buses; the toggle.
- **Out of scope:** —

## ARR-T-18 — Web alert banner and dialog
- **Goal:** `AlertBanner` on the stop page, the expanded sheet and the route page. Tapping it opens the full
  text in a dialog.
- **Files (expected):** `apps/web/src/features/arrivals/AlertBanner.tsx`, `AlertBanner.test.tsx`, changes
  to `StopDetails.tsx` and `RoutePage.tsx`.
- **Design (UI tasks):** frames 3512, 3622, 4441, 4630.
- **Acceptance criteria:** ARR-REQ-14/AC-1, AC-2. A failed load hides the banner silently.
- **Tests required:** language pick, the dialog opens, hidden on error.
- **Out of scope:** —

## ARR-T-19 — PWA: offline caching, manifest, install card
- **Goal:** Workbox runtime caching per architecture.md §3, the app manifest and icons, and the install card
  that appears only after arrivals were seen once.
- **Files (expected):** a change to `apps/web/vite.config.ts` (runtime caching rules),
  `apps/web/public/icons/*`, `apps/web/src/features/arrivals/InstallCard.tsx`, `InstallCard.test.tsx`.
- **Allowed by this issue:** change `vite.config.ts`.
- **Design (UI tasks):** frame 2867.
- **Acceptance criteria:** ARR-REQ-09/AC-1; ARR-REQ-12/AC-1, AC-2; ARR-REQ-15/AC-6 (tiles cached).
- **Tests required:** InstallCard rules (not before arrivals; dismiss persists).
- **Manual check:** airplane-mode reload on Android and iOS; install on both (production URL, HTTPS).
- **Out of scope:** push notifications.
- 2026-12-11 — Approved at G3 (PR #3)
- 2026-12-14 — ARR-T-03 acceptance criterion: migrations are applied with `db:migrate` (Bun.sql migrator), not `drizzle-kit migrate` (review of #6, R1-04); In Review
- 2026-12-14 — Approved with the #6 changes (PR #26)
