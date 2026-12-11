---
title: API Mapping — Arrivals at a stop
feature: arrivals
key: ARR
doc_type: api-mapping
status: Approved            # Draft | In Review | Approved | Superseded
owner: Claude Code
approver: Doe-P
approved_in: https://github.com/Doe-P/vientiane-brt/pull/2             # PR link
updated: 2026-12-11
related: [api-spec.md, architecture.md, ui-ux-spec.md, ADR-0001, ADR-0002, ADR-0003]
---

# API Mapping — Arrivals at a stop

How each field and error in api-spec.md moves through the code, both sides.
Questions raised while mapping go to Open questions in requirements.md (`Blocks: G2` unless they can wait).
Shared types: Eden Treaty (`typeof app`) plus `packages/shared`. Paths follow ADR-0004. Short names used
below: `net` = `apps/api/src/modules/network/service.ts`, `arr` = `apps/api/src/modules/arrivals/service.ts`,
`live` = `apps/api/src/live/`, `feat` = `apps/web/src/features/arrivals/`.

## Request: web input → shared type → API schema → service → storage
Every route is a GET, and no input is stored.

| Web source (form field / param) | Shared type field | Schema field + validation (`t.*`) | Service / entity field | Column | Conversion |
|---|---|---|---|---|---|
| URL `/stop/:id`, tapped stop on the map, picker row, saved-stop chip | `StopId` (string) | `params.id: t.String({ minLength: 1, maxLength: 64 })` | `net.getStop(id)`, `arr.stopArrivals(id)` | `stops.id` (via memory) | none (exact match, case-sensitive) |
| URL `/route/:id`, route chip, every pattern on Home | `PatternId` | `params.id: t.String({ minLength: 1, maxLength: 64 })` | `net.getPattern(id)`, `arr.patternArrivals(id)`, `arr.patternVehicles(id)` | `patterns.id` | none |
| Browser Geolocation (`coords.latitude/longitude`), once | `{ lat, lon }` | `query.lat: t.Numeric({ minimum: -90, maximum: 90 })`, `query.lon: t.Numeric({ minimum: -180, maximum: 180 })`, `query.limit: t.Optional(t.Integer({ minimum: 1, maximum: 10, default: 5 }))` | `net.nearby({ lat, lon }, limit)` | `stops.location` (memory copy) | string → number by `t.Numeric`; never logged or stored |
| Stop page / banner route filter | `RouteId` | `query.route_id: t.Optional(t.String({ minLength: 1, maxLength: 64 }))` | `alerts.active(route_id)` | `alerts.route_id` | none |
| WebSocket `{ sub }` / `{ unsub }` | `WsClientMsg` | `t.Union([t.Object({ sub: t.String({ pattern: '^(stop\|pattern):[^\\s]{1,64}$' }) }), t.Object({ unsub: … })])` | `ws/hub.subscribe(ws, topic)` | — | topic split on the first `:` |

## Response: storage → row → response schema → web view
In the table, "memory" means the network loaded at start (architecture §3). Response schemas live in each
module's `schemas.ts`; `Arrival` is in `apps/api/src/lib/schemas.ts` and its TS type is in
`packages/shared/src/types.ts`.

| Column / row field | Response schema field | JSON key | Web usage (component / prop) | Null handling |
|---|---|---|---|---|
| `routes.id, short_name, name_lo, name_en` | `Route` | `routes[].id`, `short_name`, `name_lo`, `name_en` | Route chip `ສາຍ {short_name}`, `RoutePage` title; name picked by `i18n.language` | not null |
| `routes.color` (char 6) | `color: t.String({ pattern: '^#[0-9A-F]{6}$' })` | `routes[].color` | `LiveMap` line paint, mapped to the `route-1`… theme token when it matches, else used as is | `'#' + upper(color)` in `net` |
| `patterns.id, direction, headsign_*` | `PatternRef` | `routes[].patterns[]`, `stops[].patterns[]` | `DirectionCard` header "To {headsign}", direction toggle | not null |
| `patterns.shape` (LineString) | `shape: GeoJSON LineString` | `shape` | `LiveMap` line source; `RoutePage` map | `ST_AsGeoJSON` at load → parsed object |
| `patterns.length_m` | `t.Integer` | `length_m` | Route diagram scale | `Math.round` |
| `pattern_stops.seq, dist_m` + `stops.*` | `PatternStop` | `stops[].id, seq, dist_m, name_lo, name_en, lat, lon` | Route diagram rows, map stop circles and labels | `dist_m` rounded; `lat/lon` from `ST_Y/ST_X` |
| `segment_times.median_s` (cumulative for band) | `typical_s: t.Integer({ minimum: 0 })` | `stops[].typical_s` | `WhereTo` ride minutes = `rideSeconds(from, to)` / 60, rounded up | first stop 0; a missing segment uses `config.tuning.defaultSegmentS` and logs a warning |
| hour band / day type used | `typical_at` | `typical_at.hour_band`, `.day_type` | `WhereTo` refetches the pattern when the current band differs and it is online | not null |
| `headways.*` | `Headway[]` | `headways[].start`, `end`, `headway_s` | Offline `scheduleSlots()`, `arrivals.chip.every` labels | `time` → `"HH:MM"` |
| min/max of headways | `service` | `service.first`, `service.last` | `arrivals.service.closed.body` "starts at {time}" | not null (pattern without headways is rejected by the import) |
| `stops.*` + `pattern_stops` | `StopListItem` | `stops[]` (`GET /stops`) | `StopPicker` search (both names), map | `patterns[]` empty when unserved (→ `arrivals.stop.noRoute`) |
| haversine distance | `distance_m: t.Integer` | `stops[].distance_m` | `arrivals.walk` "~{min} min · {m} m" with `walkMinutes(distance_m)` | not null |
| `live.arrivals[stop_id]` | `StopArrivals` | `stop_id, updated_at, in_service, service_starts_at, directions[]` | `StopSheet` / `StopPage` → `DirectionCard` per direction → `ArrivalRow` per arrival; `updated_at` → `arrivals.updated` and the stale pill after 2 min | `service_starts_at` null while in service; `directions` empty → `arrivals.stop.noRoute` |
| `Arrival` (computed) | `Arrival` | `source, eta_s, eta_min_s, eta_max_s, headway_s, vehicle_id, data_age_s` | `Badge` by `source`; `ArrivalRow` text per ARR-D-12: under 60 s live/report → `arrivals.eta.arriving`, first schedule slot → `arrivals.eta.within`, else `arrivals.eta.range`; card note `arrivals.schedule.every` from `headway_s` | `headway_s` only for schedule; `vehicle_id`/`data_age_s` null for schedule |
| `live.patternArrivals[pattern_id]` | `PatternArrivals` | `pattern_id, updated_at, in_service, stops[].stop_id, seq, next` | `LiveMap` stop labels: live/report "{min}–{max} min", schedule `arrivals.chip.every` | `next` null → label hidden |
| `live.vehicles[pattern_id]` | `PatternVehicles` | `vehicles[].id, source, dist_m, lat, lon, next_stop_seq, data_age_s, next_stops[]` | `LiveMap` bus markers; `BusSheet` "From riders {n} s ago" (`arrivals.vehicle.age`) and next stops (`arrivals.vehicle.nextStops`); route diagram position | `next_stop_seq` null and `next_stops` empty after the last stop; list empty until `ride` ships |
| `alerts.*` | `Alert` | `alerts[].id` (bigserial → string), `route_id`, `title_*`, `body_*`, `starts_at`, `ends_at` | `AlertBanner` (title), dialog (body) | `route_id` null = all routes; `ends_at` null = open-ended |
| `timestamptz` / computed `Date` | `t.String({ format: 'date-time' })` | every `*_at` | `Intl.DateTimeFormat` "HH:mm" in Asia/Vientiane | formatted with `+07:00` by `shared/time.toVientianeIso()` |

## Errors: API → web → user
Error body and classes are defined in ADR-0003. The web helper `lib/api.ts → errorCode(res)` returns the
`error.value.error.code` of a failed Eden call. If the body cannot be parsed, it returns `'NETWORK'`.

| HTTP status / code (api-spec.md) | Thrown in (API file) | Web detection (Eden Treaty client) | What the user sees | Message key | REQ |
|---|---|---|---|---|---|
| 404 NOT_FOUND (stop) | `net.getStop`, `arr.stopArrivals` → `NotFoundError` | `errorCode === 'NOT_FOUND'` in `useStop` / `useStopArrivals` | Not-found state + link to the stop list | `arrivals.stop.notFound.title/body` | ARR-REQ-11/AC-2 |
| 404 NOT_FOUND (pattern) on `/patterns/:id`, `/vehicles` | `net.getPattern`, `arr.patternVehicles` | same, in `usePattern` / `usePatternVehicles` | `RoutePage`: not-found state + stop list link | `arrivals.route.notFound.title/body` (new keys, ui-ux-spec copy table) | ARR-REQ-11/AC-2 |
| 404 NOT_FOUND on `/patterns/:id/arrivals` | `arr.patternArrivals` | same, in `usePatternArrivals` | Labels of that pattern dropped; the line stays | — | ARR-REQ-11 |
| 400 VALIDATION_FAILED (`/stops/nearby`) | Elysia validation → onError | `errorCode === 'VALIDATION_FAILED'` in `useNearbyStops` | Falls back to the stop list, no message | — | ARR-REQ-07/AC-3 |
| 400 VALIDATION_FAILED (bad id, e.g. 65 chars) | Elysia validation → onError | same | Treated like not found | `arrivals.stop.notFound.*` | ARR-REQ-11/AC-2 |
| 500 INTERNAL (`/routes`, `/stops`, `/patterns/:id`) | onError fallback | `errorCode === 'INTERNAL'` | Cached copy (SW) if any; else load-error card with Try again | `arrivals.error.load.title/body`, `arrivals.common.retry` | ARR-REQ-11/AC-1 |
| 500 INTERNAL (`/stops/:id/arrivals`, `/patterns/:id/arrivals`) | onError fallback | same | Last data stays with `arrivals.updated`; with no data, the load-error card (stop) or schedule labels from cached headways (map) | `arrivals.error.load.*`, `arrivals.updated` | ARR-REQ-11/AC-1 |
| 500 INTERNAL (`/alerts`) | onError fallback | same, in `useAlerts` | Banner hidden, no message | — | ARR-REQ-14 |
| WS `error` NOT_FOUND / VALIDATION_FAILED | `ws/hub.ts` | `lib/ws.ts` `onmessage type === 'error'` | Topic dropped; the REST query keeps polling for that item | — | ARR-REQ-11 |
| WS `error` TOO_MANY_SUBSCRIPTIONS | `ws/hub.ts` | same | None; `lib/ws.ts` keeps at most 10 topics (refcount), so this means a bug, logged in the console | — | ARR-REQ-06 |
| Network lost (`navigator.onLine` false or fetch `TypeError`) | — | `errorCode === 'NETWORK'`, `online`/`offline` events | Dark "No signal" banner, schedule slots from cached headways | `arrivals.offline.banner` | ARR-REQ-09 |
| Socket drop (close, or 2 missed 30 s pings) | — | `lib/ws.ts` | No message; queries switch to `refetchInterval: 20000`, socket retries with back-off 1 → 30 s | — | ARR-REQ-06/AC-2 |
| Timeout (10 s, `AbortSignal.timeout`) | — | `errorCode === 'NETWORK'` (AbortError) | As network lost for that query, without the offline banner if `navigator.onLine` | `arrivals.updated.stale` after 2 min | ARR-REQ-06/AC-2, ARR-REQ-11/AC-1 |
| Unparsable response (HTML from a proxy, bad JSON) | — | Eden `error` with no `error.code` → `'NETWORK'` | Same as a timeout | `arrivals.error.load.*` when no data | ARR-REQ-11/AC-1 |

## Files
- API modules:
  - `apps/api/src/modules/network/`, `modules/arrivals/`, `modules/alerts/` (index, service, schemas);
  - `apps/api/src/live/`, `apps/api/src/ws/`;
  - `apps/api/src/lib/{errors,schemas,time}.ts`.
- Shared types: `packages/shared/src/{types,schedule,arrivals,route,time,constants}.ts`.
- Web:
  - pages `apps/web/src/pages/{Home,Stop,Route,NotFound}Page.tsx`;
  - `apps/web/src/features/arrivals/` (components and `queries.ts`);
  - `apps/web/src/lib/{api,ws,storage,i18n}.ts`;
  - `apps/web/src/locales/{lo,en}.json`.
- Schema / migration: `apps/api/src/db/schema.ts`, `apps/api/drizzle/0000_postgis.sql`,
  `0001_network.sql` (ADR-0001).

## Changelog
- 2026-12-11 — Draft created; In Review (G2)
- 2026-12-11 — Approved at G2 (PR #2)

