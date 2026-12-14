---
title: Architecture — Arrivals at a stop
feature: arrivals
key: ARR
doc_type: architecture
status: Approved            # Draft | In Review | Approved | Superseded
owner: Claude Code
approver: Doe-P
approved_in: https://github.com/Doe-P/vientiane-brt/pull/2             # PR link
updated: 2026-12-14
related: [requirements.md, api-spec.md, ui-ux-spec.md, api-mapping.md, ADR-0001, ADR-0002, ADR-0003, ADR-0004, ADR-0005, docs/diagrams/02-check-arrivals.sequence.html, docs/diagrams/04-eta-pipeline.dataflow.html, docs/diagrams/06-database.erd.html]
---

# Architecture — Arrivals at a stop

Follows `docs/project/architecture.md`. Anything that departs from it needs an ADR.
Questions raised while designing go to Open questions in requirements.md (`Blocks: G2` unless they can wait).

This is the first feature with code. It relies on the project-wide decisions in **ADR-0001** (Drizzle on
Bun.sql), **ADR-0002** (`t` validation), **ADR-0003** (error body), **ADR-0004** (folder layout) and
**ADR-0005** (config). Paths below follow ADR-0004.

## 1. Context
Arrivals is the passenger read side of the product:
- the map home (ARR-REQ-15 … 18);
- stop pages with the next 3 buses per direction (ARR-REQ-02 … 06);
- route pages (ARR-REQ-08);
- stop search and nearby stops (ARR-REQ-07);
- alerts (ARR-REQ-14);
- offline use (ARR-REQ-09);
- language (ARR-REQ-10) and saved stops (ARR-REQ-13).

It writes nothing to the database. Live and report vehicles come later from feature `ride`. Until then every
arrival is a schedule slot, and the design works fully in that state (requirements §6).

Three ideas shape the design:
1. **The transit network is small and static**: 1–2 routes depending on ARR-Q-02, a few dozen stops, 2 patterns
   per route, and one table of segment times. The API loads it from PostgreSQL into memory at start and on reload. Every passenger read is
   answered from memory: no DB query per request (technical spec: "live state in process memory").
2. **Arrivals are recomputed on a timer, not on events.** Schedule slots move as the clock and the headway
   windows move. A 5 s tick (`config.tuning.liveTickMs`) rebuilds all arrivals, compares them with the last
   ones and publishes only what changed. Feature `ride` will also call the same `recompute()` when a vehicle
   moves.
3. **The schedule-slot rules are pure shared code.** The API runs them online. The web runs the same
   functions offline from cached headways (ARR-D-05). The two can never disagree.

## 2. Affected code
| Workspace | Part | File | New / Changed | Purpose | REQ |
|---|---|---|---|---|---|
| Shared | schedule slots | `packages/shared/src/schedule.ts` | New | `scheduleSlots(headways, now, n)`, `serviceWindow(headways, now)`: slot k covers (k−1)·h … k·h, headway of the window each slot starts in, service hours | ARR-REQ-05, ARR-D-02, ARR-D-05 |
| Shared | merge live + schedule | `packages/shared/src/arrivals.ts` | New | `mergeArrivals(vehicleEtas, slots, n)`: a vehicle replaces the slot it ends before; no duplicate bus; sorted by `eta_min_s` | ARR-REQ-04, ARR-REQ-05/AC-3 |
| Shared | route geometry | `packages/shared/src/route.ts` | New | `pointAtDistance(shape, dist_m)`, `haversineM(a, b)`, `walkMinutes(m)` (× 1.3 ÷ 80, ARR-D-16), `rideSeconds(typical_s_from, typical_s_to)` | ARR-REQ-07, ARR-REQ-15, ARR-REQ-18 |
| Shared | time | `packages/shared/src/time.ts` | New | Vientiane local time (UTC+7, no DST), `hourBand`, `dayType` | ARR-REQ-05 |
| Shared | types, constants | `packages/shared/src/types.ts`, `constants.ts` | New | `Arrival`, `Source`, `Headway`; `WALK_M_PER_MIN`, `WALK_DETOUR_FACTOR`, `SERVICE_TZ_OFFSET_MIN` | — |
| API | DB schema + migration | `apps/api/src/db/schema.ts`, `db/types.ts`, `apps/api/drizzle/0000_*.sql`, `0001_*.sql` | New | PostGIS extension; tables in §4 (ADR-0001) | — |
| API | network module | `apps/api/src/modules/network/{index,service,schemas}.ts` | New | `GET /routes`, `/patterns/:id`, `/stops`, `/stops/nearby`, `/stops/:id`; in-memory network, `loadNetwork()` / `reloadNetwork()` | ARR-REQ-07, 08, 11, 15, 18 |
| API | arrivals module | `apps/api/src/modules/arrivals/{index,service,schemas}.ts` | New | `GET /stops/:id/arrivals`, `/patterns/:id/arrivals`, `/patterns/:id/vehicles` | ARR-REQ-02 … 06, 08, 15, 17 |
| API | alerts module | `apps/api/src/modules/alerts/{index,service,schemas}.ts` | New | `GET /alerts` (read only; `admin` writes later) | ARR-REQ-14 |
| API | live state | `apps/api/src/live/{state,eta,tick}.ts` | New | `vehicles[pattern_id]` (empty until `ride`), `arrivals[stop_id]`, `patternArrivals[pattern_id]`; ETA step 6 from segment times; 5 s tick + diff | ARR-REQ-03 … 06, 15, 17 |
| API | WebSocket hub | `apps/api/src/ws/{index,hub}.ts` | New | `/ws`: `sub`/`unsub`, ≤ 10 topics, publishes `arrivals`, `vehicles`, `pattern_arrivals` (≤ 1 per 5 s) | ARR-REQ-06/AC-1, ARR-REQ-15/AC-5 |
| API | errors, config, shared schemas | `apps/api/src/lib/errors.ts`, `config.ts`, `lib/schemas.ts` | New | ADR-0003, ADR-0005, ADR-0002 | ARR-REQ-11 |
| API | data import | `apps/api/scripts/import-gtfs.ts` | New (proposed, ARR-Q-19) | Load a GTFS folder + `segment_times.csv` into the tables; reused later by `admin` upload | requirements §6 |
| API | app | `apps/api/src/index.ts` | New | Mount modules under `/api/v1`, `/ws`, onError, CORS, start tick; `export type App` | — |
| Web | routes / pages | `apps/web/src/pages/HomePage.tsx`, `StopPage.tsx`, `RoutePage.tsx`, `NotFoundPage.tsx` | New | `/`, `/stop/:id`, `/route/:id` (§5) | ARR-REQ-01 … 18 |
| Web | feature components | `apps/web/src/features/arrivals/` (`LiveMap`, `StopSheet`, `BusSheet`, `WhereTo`, `DirectionCard`, `ArrivalRow`, `StopPicker`, `MyStopsChips`, `AlertBanner`, `InstallCard`) | New | Screens and states in ui-ux-spec.md | ARR-REQ-01 … 18 |
| Web | shared components | `apps/web/src/components/` (`Badge`, `Button`, `TopBar`, `BottomSheet`, `Chip`, `Banner`, `Dialog`, `LangSwitch`) | New | Foundations page components | ARR-REQ-04, 10 |
| Web | API calls | `apps/web/src/features/arrivals/queries.ts`, `lib/api.ts` | New | TanStack Query hooks over Eden Treaty | all |
| Web | live client | `apps/web/src/lib/ws.ts` | New | One socket, topic refcount, 2 missed pings → GET every 20 s, back-off reconnect | ARR-REQ-06 |
| Web | storage | `apps/web/src/lib/storage.ts` | New | localStorage: language, last stop, saved stops, install-card dismissed | ARR-REQ-01, 10, 12, 13 |
| Web | i18n, theme, PWA | `apps/web/src/locales/{lo,en}.json`, `styles/theme.css`, `vite.config.ts` (PWA plugin config) | New | keys from the ui-ux-spec.md copy table; ARR-D-13 tokens; Workbox runtime caching | ARR-REQ-09, 10 |

## 3. Data flow
Web: TanStack Query via the Eden Treaty client → API: (no guard, public) → `t` schema validation
(ADR-0002) → route handler → service → **in-memory network / live state** (PostgreSQL only at load and in
jobs). Live: WebSocket `/ws` topics `stop:<id>` and `pattern:<id>`, falling back to GET every 20 s.

**At start (and on `reloadNetwork()`)**
1. `network.service.loadNetwork()` runs 6 queries:
   - routes;
   - patterns with `ST_AsGeoJSON(shape)`;
   - stops with `ST_Y/ST_X(location)`;
   - pattern_stops ordered by `seq`;
   - headways;
   - segment_times.
2. It builds plain objects:
   - `routesById` and `patternsById` (each pattern holds its stops with `dist_m`, its shape, its headways
     and its segment times);
   - `stopsById`, with the patterns that serve each stop.
3. It swaps them in at once, so readers never see half a network.
4. `typical_s` per stop is computed here for the current hour band and day type. It is recomputed when the
   hour changes (tick), and `typical_at` says which band was used.

**Every tick (5 s) — `live/tick.ts`**
1. `now` gives the Vientiane hour band and day type (`shared/time`).
2. For every pattern:
   - `vehicleEtas` = for each vehicle in `vehicles[pattern_id]`, the step 6.1 sum of `median_s` / `p90_s`
     from the vehicle to each stop ahead. The first segment is pro-rata. Freshness rules come from step
     6.2–6.3: live ≤ 60 s, report or 60–300 s widened by ±1 min every 2 min, > 300 s dropped to schedule.
     This list is empty until `ride`.
   - `slots` = `scheduleSlots(headways, now, 3)` for each stop.
   - `mergeArrivals` gives the 3 arrivals per stop and direction, stored in `arrivals[stop_id]`.
   - `patternArrivals[pattern_id]` takes the first arrival of each stop of that pattern.
   - `next_stops` for each vehicle are its first 6 stops ahead, with the same ranges.
3. It compares the result with the previous tick by stop, pattern and vehicle. It publishes:
   - `arrivals` to `stop:<id>` for every changed stop;
   - `pattern_arrivals` to `pattern:<id>` for every changed pattern, at most once per 5 s;
   - `vehicles` to `pattern:<id>` when a vehicle moved.

**Per request**

| Endpoint | Read from | DB? |
|---|---|---|
| `GET /routes`, `/stops`, `/stops/:id`, `/patterns/:id` | network in memory | no |
| `GET /stops/nearby` | `haversineM` over all stops in memory, sorted, `limit` | no (a few dozen stops; a PostGIS KNN query is not needed at this size) |
| `GET /stops/:id/arrivals`, `/patterns/:id/arrivals`, `/patterns/:id/vehicles` | live state | no |
| `GET /alerts` | `alerts` table, `starts_at ≤ now AND (ends_at IS NULL OR ends_at > now)`, cached 60 s in memory | at most 1 query / 60 s |

**WebSocket — `ws/hub.ts`**
- It uses Bun's topic pub/sub (`ws.subscribe(topic)` / `server.publish(topic, msg)`).
- `ws.data.topics` is a set with at most 10 entries. An 11th `sub` gets `TOO_MANY_SUBSCRIPTIONS`.
- On `sub`, the current snapshot is sent at once (api-spec.md).
- The server pings every 30 s.
- The map home subscribes to `pattern:<id>` for every pattern (2–4, ARR-Q-02). The selected stop adds one `stop:` topic,
  which stays under the limit of 10.

**Offline (web, ARR-REQ-09, ARR-D-05)**
- The Workbox runtime cache in vite-plugin-pwa is **NetworkFirst** (3 s timeout) for `/routes`, `/stops`
  and `/patterns/:id`, with a cache-only fallback.
- Map tiles use **CacheFirst** with a max-entries limit.
- The arrivals endpoints are not cached (`no-store`). When offline, the stop page and the map labels call the
  shared `scheduleSlots()` with the cached `headways` and a "No signal" banner.
- No new package: Workbox comes with vite-plugin-pwa, which is already planned.

## 4. Data model
Tables, columns, primary keys and foreign keys come from the ERD (`docs/diagrams/06-database.erd.html`).
Arrivals **reads** the 7 tables below and writes none.

The constraints marked *(added at G2)* are not in the ERD yet. The task that writes the migration adds them
to the ERD source `docs/diagrams/src/06-database.erd.json` and re-renders the diagram (the HTML is never
edited by hand). `vehicles`, `reports`, `ride_sessions` and `pings` belong to feature `ride`.

| Table / entity | Field | Type | Null | Index / constraint | REQ |
|---|---|---|---|---|---|
| routes | id, short_name, name_lo, name_en, color | text, varchar(16), text, text, char(6) | no | PK id | ARR-REQ-07, 08 |
| patterns | id, route_id, direction, headsign_lo/en, shape, length_m | text, text, smallint, text, geometry(LineString,4326), real | no | PK id; FK route_id → routes; CHECK direction IN (0,1) *(added at G2)*; GIST(shape) *(ERD, added in #6)* | ARR-REQ-08, 15 |
| stops | id, name_lo, name_en, location, verified | text, text, text, geometry(Point,4326), boolean | no | PK id; GIST(location) for `ride` *(added at G2)* | ARR-REQ-07 |
| pattern_stops | pattern_id, seq, stop_id, dist_m | text, smallint, text, real | no | PK (pattern_id, seq); FK pattern_id → patterns, stop_id → stops; INDEX (stop_id) *(ERD, added in #6)* | ARR-REQ-03, 08 |
| headways | pattern_id, start_time, end_time, headway_s | text, time, time, integer | no | PK (pattern_id, start_time); FK pattern_id → patterns; CHECK headway_s > 0, end_time > start_time *(added at G2)* | ARR-REQ-05 |
| segment_times | pattern_id, from_seq, hour_band, day_type, median_s, p90_s, sample_count, updated_at | text, smallint, smallint, text, integer ×3, timestamptz | no | PK (pattern_id, from_seq, hour_band, day_type); FK pattern_id → patterns; CHECK day_type IN ('weekday','weekend'), p90_s ≥ median_s *(added at G2)* | ARR-REQ-03, 18 |
| alerts | id, route_id, title_lo/en, body_lo/en, starts_at, ends_at, created_at | bigserial, text, text ×4, timestamptz ×3 | route_id, ends_at yes | PK id; FK route_id → routes; INDEX (starts_at, ends_at) *(added at G2)* | ARR-REQ-14 |

**Migrations** (ADR-0001):
- `0000_postgis.sql` (custom) runs `CREATE EXTENSION IF NOT EXISTS postgis`.
- `0001_network.sql` creates the 7 tables.
- They are applied with `bun run --filter '@vientiane-brt/api' db:migrate` (the `drizzle-orm/bun-sql` migrator). `drizzle-kit` only generates them, because `drizzle-kit migrate` needs a `pg`/`postgres` driver, which ADR-0001 rules out.
- Both are reversible by dropping them, because they are new and empty.
- No backfill. Data comes from the import script, which is ARR-Q-19.
- Who owns the first migration of the shared ERD is ARR-Q-18.

**Derived values (not stored)**
- `service.first` / `service.last` = min `start_time` / max `end_time` of the pattern's headways.
- `typical_s` = cumulative `median_s` for the current band.
- `lat` / `lon` of a vehicle = `pointAtDistance(shape, dist_m)`.

## 5. Web rendering
| Route | Page component | Data loaded where (query / socket) | Cache / refetch / offline (PWA) | Page title |
|---|---|---|---|---|
| `/` | `pages/HomePage.tsx` (map + bottom sheet; desktop: left panel + map, ARR-D-15) | `useRoutes`, `useStops`, `usePattern(id)` for every pattern, `usePatternArrivals(id)` + `usePatternVehicles(id)` via socket `pattern:<id>`; selected stop: `useStopArrivals(id)` via `stop:<id>`; `useNearbyStops` after location; `useAlerts` | Network data `staleTime` 1 h and SW NetworkFirst; live data `staleTime` 0, updated from the socket with `queryClient.setQueryData`, else polled every 20 s; offline: labels from cached headways | `BRT ວຽງຈັນ` / `Vientiane BRT` |
| `/stop/:id` | `pages/StopPage.tsx` | `useStop(id)`, `useStopArrivals(id)` (socket `stop:<id>`), `useAlerts(route_id)` | As above; 404 shows not-found state | `{stop} — BRT ວຽງຈັນ` |
| `/route/:id` | `pages/RoutePage.tsx` (diagram / map tabs) | `usePattern(id)`, `usePatternVehicles(id)` (socket `pattern:<id>`) | As above | `{route} — BRT ວຽງຈັນ` |
| `*` | `pages/NotFoundPage.tsx` | — | — | `ບໍ່ພົບປ້າຍນີ້ — BRT ວຽງຈັນ` |

The stop picker and "Where to?" are overlays on `/` without their own URL (ui-ux-spec.md). The map is MapLibre
GL with OpenFreeMap tiles; the line, stops and labels are GeoJSON sources rebuilt from the query data.

## 6. Access control
| Endpoint / route | Who may call it | Enforced by |
|---|---|---|
| `GET /api/v1/routes`, `/patterns/:id`, `/patterns/:id/arrivals`, `/patterns/:id/vehicles`, `/stops`, `/stops/nearby`, `/stops/:id`, `/stops/:id/arrivals`, `/alerts` | Anyone (public) | No guard; CORS allows `config.env.CORS_ORIGIN` only for browsers |
| `/ws` | Anyone (public) | 10-topic limit per connection in `ws/hub.ts` |
| Web routes `/`, `/stop/:id`, `/route/:id` | Anyone | — |

## 7. Translations
Keys go in `apps/web/src/locales/lo.json` and `en.json` under `arrivals.*` (ADR-0004). The keys are listed
in ui-ux-spec.md → Copy table. Error codes map to `arrivals.error.*` (api-mapping.md).

## 8. Reuse
There is no code yet. Inside this feature:
- the slot, merge and geometry helpers in `packages/shared` are used by both the API and the web;
- `network.service` is exported for `ride` (pattern matching) and `admin` (reload after GTFS upload);
- `live/state` is the store that `ride` will write vehicles into.

## 9. New dependencies / patterns
| Dependency / pattern | Where | ADR |
|---|---|---|
| `drizzle-orm`, `drizzle-kit` (dev) | apps/api | ADR-0001 |
| `t` validation, error shape, module layout, config modules | project-wide | ADR-0002 … 0005 |
| In-memory network + timer-driven live state | apps/api | Already in `docs/project/architecture.md` ("live state … in process memory") |

Everything else is already planned in `docs/project/tech-stack.md`: Elysia, Eden, TanStack Query, React
Router, MapLibre, Tailwind, react-i18next and vite-plugin-pwa. The scaffold task installs them.

## 10. Non-functional design
- **Security:**
  - Public and read-only, with no auth.
  - Every param and query is validated (ADR-0002).
  - `lat` / `lon` of `/stops/nearby` are not logged: the request logger drops the query string for that path.
  - No personal data on the server. Saved stops and language stay in localStorage.
  - Errors never expose internals (ADR-0003).
  - WebSocket topics are validated and limited to 10.
- **Performance:**
  - No DB query per passenger request.
  - Payloads stay small: `/patterns/:id` with its shape is about 10–20 KB, `/stops` is about 6 KB, and
    `pattern_arrivals` is under 2 KB.
  - Each tick is a few dozen stops × 2 directions of arithmetic, well under 5 ms.
  - "New data on screen within 5 s": the 5 s tick plus the socket push.
  - Home within 3 s on 4G: the app shell is precached by the SW, the network JSON is cached, and tiles
    are vector tiles.
- **Feature flag / kill switch:** n/a (requirements §5: none).
- **Offline / slow network / timeout / retry:**
  - Socket drop → GET every 20 s.
  - Fetch timeout 10 s → keep the last data with "Updated hh:mm".
  - Offline → cached network plus schedule slots built on the device.
  - Error paths are in api-mapping.md.
  - TanStack Query retries GETs twice with back-off and never retries a 4xx.
- **Environments (local, production):**
  - Same code.
  - Local uses Docker Compose Postgres + PostGIS and `CORS_ORIGIN=http://localhost:5173`.
  - Production sits behind Caddy and Cloudflare.
  - The tick and the socket run in the single API process. One process is enough for the MVP; scaling out
    would need a shared pub/sub, which is noted below.

## 11. Risks & trade-offs
- **One API process holds the live state.** A restart loses `vehicles`, which `ride` rebuilds within about
  one ping interval. Schedule slots are recomputed at start. Scaling past one process would need Redis or
  Postgres LISTEN/NOTIFY: out of MVP scope.
- **Timer-driven recompute** costs a little CPU even when nobody is connected. It is negligible at this size,
  and the tick can skip publishing when no socket is subscribed.
- **`typical_s` depends on the hour band** at fetch time. The web caches `/patterns/:id` for up to 1 h, so
  "Where to?" may use the previous band's times for a while. This is accepted because it is labelled as
  approximate.
- **No real stops yet (ARR-Q-01).** The import script and the tests use placeholder GTFS until the field survey.
- **Drizzle and LineString:** a custom type, covered by a unit test (ADR-0001).

## Changelog
- 2026-12-11 — Draft created; In Review (G2)
- 2026-12-11 — Approved at G2 (PR #2)
- 2026-12-14 — §4: added the two network indexes the ERD's Indexes card lists (GIST `patterns.shape`, `pattern_stops (stop_id)`) and how migrations are applied (review of #6, R1-01 and R1-04); In Review
- 2026-12-14 — Approved with the #6 changes (PR #26)
