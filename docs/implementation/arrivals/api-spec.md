---
title: API Specification — Arrivals at a stop
feature: arrivals
key: ARR
doc_type: api-spec
status: Approved            # Draft | In Review | Approved | Superseded
owner: Claude Code
approver: Doe-P
approved_in: https://github.com/Doe-P/vientiane-brt/pull/2             # PR link
updated: 2026-12-11
related: [requirements.md, user-flow.md, ui-ux-spec.md, docs/diagrams/02-check-arrivals.sequence.html, docs/diagrams/06-database.erd.html]
---

# API Specification — Arrivals at a stop

> The API is built in this repo (`apps/api`), so this file is the contract: the API implements it and
> the web (`apps/web`) consumes it. It is designed in G1 from the requirements. Every field and error
> traces to a requirement; anything unclear goes to Open questions in requirements.md (`Blocks: G1`).
> After approval, a change to a route, field or error sets this file back to In Review.
> External APIs the feature calls (maps, OAuth, storage, …) go in `api/<provider>.md`, kept verbatim.

Conventions: prefix `/api/v1` · JSON · times ISO 8601 with offset, time zone Asia/Vientiane (`+07:00`) ·
durations in whole seconds (`_s`), distances in whole metres (`_m`) · coordinates WGS84 `lat`/`lon` ·
every passenger route here is **public** (no auth) · error body (ADR-0003):

```json
{ "error": { "code": "NOT_FOUND", "message": "Stop not found" } }
```

`message` is English for logs only; the web shows its own translated text per `code`.
Bilingual names come as `name_lo` / `name_en`; the web picks by language (ARR-REQ-10).

Differences from the technical spec's API table:
- `GET /stops` and `GET /stops/:id` are added, for the stop list and the stop page header
  (ARR-REQ-07/AC-4, ARR-REQ-11/AC-2).
- For the map-first design (ARR-D-09): `GET /patterns/:id/arrivals` and its `pattern_arrivals` WebSocket
  message are added (ARR-Q-14), `vehicles[].next_stops[]` is added (ARR-Q-14), and
  `stops[].typical_s` is added to `GET /patterns/:id` (ARR-Q-15).
- Everything else matches the technical spec.

Shared object — **Arrival**

| Field | Type | Nullable | Notes |
|---|---|---|---|
| source | `"live"` \| `"report"` \| `"schedule"` | no | ARR-REQ-04 |
| eta_s | integer ≥ 0 | no | Best estimate from now. For `schedule`: half the headway |
| eta_min_s | integer ≥ 0 | no | Lower end of the ETA range. `schedule` first slot: 0 |
| eta_max_s | integer ≥ eta_min_s | no | Upper end. `schedule` first slot: `headway_s` |
| headway_s | integer > 0 | yes | Set only when `source = "schedule"` (UI: "every ~X min", ARR-D-02) |
| vehicle_id | string | yes | Set for `live` / `report`; matches `GET /patterns/:id/vehicles` |
| data_age_s | integer ≥ 0 | yes | Age of the vehicle's last position; null for `schedule` |

## GET /routes
- **Purpose:** all BRT routes with both directions, for the stop list and route pages · **REQ:** ARR-REQ-07/AC-4, ARR-REQ-08/AC-1
- **Access:** public
- **Rate limit:** none (cacheable: `Cache-Control: public, max-age=3600`; the PWA keeps it offline, ARR-REQ-09/AC-1)
- **Idempotent:** yes

### Request
No parameters.

### Response — 200
| Field | Type | Nullable | Notes |
|---|---|---|---|
| routes[].id | string | no | GTFS route_id |
| routes[].short_name | string | no | e.g. "1" |
| routes[].name_lo / name_en | string | no | |
| routes[].color | string `#RRGGBB` | no | From GTFS; the web maps it to a theme token |
| routes[].patterns[].id | string | no | |
| routes[].patterns[].direction | 0 \| 1 | no | |
| routes[].patterns[].headsign_lo / headsign_en | string | no | |

```json
{ "routes": [ { "id": "L1", "short_name": "1", "name_lo": "…", "name_en": "Dongdok – Talat Sao", "color": "#1E88E5",
  "patterns": [ { "id": "L1-0", "direction": 0, "headsign_lo": "…", "headsign_en": "Talat Sao" } ] } ] }
```

### Errors
| HTTP status | Error code | When | Web behaviour | REQ |
|---|---|---|---|---|
| 500 | INTERNAL | Unexpected failure | Use cached copy; if none, "could not load" + Try again | ARR-REQ-11/AC-1 |

## GET /patterns/:id
- **Purpose:** shape and ordered stops of one direction, for the route diagram, the map and "Where to?" · **REQ:** ARR-REQ-08/AC-1, ARR-REQ-08/AC-3, ARR-REQ-15/AC-6, ARR-REQ-18/AC-2
- **Access:** public
- **Rate limit:** none (cacheable, max-age 3600; kept offline)
- **Idempotent:** yes

### Request
| In | Field | Type | Required | Validation | Notes |
|---|---|---|---|---|---|
| path | id | string | yes | 1–64 chars | pattern id |

### Response — 200
| Field | Type | Nullable | Notes |
|---|---|---|---|
| id, route_id, direction, headsign_lo, headsign_en | | no | as in `/routes` |
| length_m | integer | no | |
| shape | GeoJSON LineString | no | `[lon, lat]` order |
| stops[].id / name_lo / name_en | string | no | |
| stops[].seq | integer | no | 1-based order |
| stops[].dist_m | integer | no | Distance along route |
| stops[].lat / lon | number | no | |
| stops[].typical_s | integer ≥ 0 | no | Typical driving time in seconds from the first stop to this stop: the sum of the median segment times for the hour band and day type in `typical_at`. Ride time between two stops = the difference. Used by "Where to?" (ARR-REQ-18/AC-2, ARR-Q-15). The first stop is 0 |
| typical_at | `{ hour_band: 0–23, day_type: "weekday" \| "weekend" }` | no | Which segment times `typical_s` uses. The web uses the cached values offline and when the hour has changed since the fetch |
| service.first / last | string `HH:MM` | no | Service window of this pattern (ARR-Q-04), e.g. "06:00" / "22:00" |
| headways[] | `{ start_time: "HH:MM", end_time: "HH:MM", headway_s }` | no | From GTFS frequencies. Lets the web build schedule slots offline (ARR-REQ-09/AC-2, ARR-D-05) |

```json
{ "id": "L1-0", "route_id": "L1", "direction": 0, "headsign_lo": "…", "headsign_en": "Talat Sao", "length_m": 12850,
  "shape": { "type": "LineString", "coordinates": [[102.65, 18.03], [102.61, 17.97]] },
  "stops": [ { "id": "S01", "seq": 1, "dist_m": 0, "name_lo": "…", "name_en": "Dongdok", "lat": 18.03, "lon": 102.65, "typical_s": 0 } ],
  "typical_at": { "hour_band": 10, "day_type": "weekday" },
  "service": { "first": "06:00", "last": "22:00" },
  "headways": [ { "start_time": "06:00", "end_time": "09:00", "headway_s": 360 } ] }
```

### Errors
| HTTP status | Error code | When | Web behaviour | REQ |
|---|---|---|---|---|
| 404 | NOT_FOUND | Unknown pattern id | "Route not found" + link to stop list | ARR-REQ-11/AC-2 |

## GET /stops
- **Purpose:** every stop with the patterns that serve it, for the searchable stop list · **REQ:** ARR-REQ-07/AC-4, ARR-REQ-09/AC-1
- **Access:** public
- **Rate limit:** none (cacheable, max-age 3600; kept offline)
- **Idempotent:** yes

### Request
No parameters.

### Response — 200
| Field | Type | Nullable | Notes |
|---|---|---|---|
| stops[].id / name_lo / name_en | string | no | |
| stops[].lat / lon | number | no | |
| stops[].patterns[] | `{ pattern_id, seq }` | no | Empty when no pattern serves it (ARR-REQ-11/AC-3) |

```json
{ "stops": [ { "id": "S01", "name_lo": "…", "name_en": "Dongdok", "lat": 18.03, "lon": 102.65,
  "patterns": [ { "pattern_id": "L1-0", "seq": 1 } ] } ] }
```

### Errors
| HTTP status | Error code | When | Web behaviour | REQ |
|---|---|---|---|---|
| 500 | INTERNAL | Unexpected failure | Cached copy, else "could not load" + Try again | ARR-REQ-11/AC-1 |

## GET /stops/nearby
- **Purpose:** the 5 stops nearest to the passenger · **REQ:** ARR-REQ-07/AC-2
- **Access:** public
- **Rate limit:** none in MVP
- **Idempotent:** yes. The position is used for the query only and is not stored or logged (requirements §5).

### Request
| In | Field | Type | Required | Validation | Notes |
|---|---|---|---|---|---|
| query | lat | number | yes | -90–90 | |
| query | lon | number | yes | -180–180 | |
| query | limit | integer | no | 1–10, default 5 | |

### Response — 200
| Field | Type | Nullable | Notes |
|---|---|---|---|
| stops[] | as in `GET /stops` | no | Nearest first |
| stops[].distance_m | integer | no | Straight-line distance; the UI labels it as approximate walking distance |

```json
{ "stops": [ { "id": "S04", "name_lo": "…", "name_en": "Nong Phaya", "lat": 18.0, "lon": 102.63, "distance_m": 240,
  "patterns": [ { "pattern_id": "L1-0", "seq": 4 }, { "pattern_id": "L1-1", "seq": 9 } ] } ] }
```

### Errors
| HTTP status | Error code | When | Web behaviour | REQ |
|---|---|---|---|---|
| 400 | VALIDATION_FAILED | lat/lon missing or out of range | Fall back to the stop list | ARR-REQ-07/AC-3 |

## GET /stops/:id
- **Purpose:** one stop's names and the patterns serving it, for the stop page header and unknown links · **REQ:** ARR-REQ-03, ARR-REQ-11/AC-2, ARR-REQ-11/AC-3
- **Access:** public
- **Rate limit:** none (cacheable, max-age 3600)
- **Idempotent:** yes

### Request
| In | Field | Type | Required | Validation | Notes |
|---|---|---|---|---|---|
| path | id | string | yes | 1–64 chars | |

### Response — 200
Same object as one item of `GET /stops`, plus `patterns[].direction`, `patterns[].route_id`,
`patterns[].headsign_lo`, `patterns[].headsign_en`.

### Errors
| HTTP status | Error code | When | Web behaviour | REQ |
|---|---|---|---|---|
| 404 | NOT_FOUND | Unknown stop id | "Stop not found" + link to stop list | ARR-REQ-11/AC-2 |

## GET /stops/:id/arrivals
- **Purpose:** next 3 arrivals per direction at a stop · **REQ:** ARR-REQ-02, ARR-REQ-03, ARR-REQ-04, ARR-REQ-05, ARR-REQ-06/AC-2
- **Access:** public
- **Rate limit:** none in MVP (answered from memory, `arrivals[stop_id]`). `Cache-Control: no-store`.
- **Idempotent:** yes

### Request
| In | Field | Type | Required | Validation | Notes |
|---|---|---|---|---|---|
| path | id | string | yes | 1–64 chars | stop id |

### Response — 200
| Field | Type | Nullable | Notes |
|---|---|---|---|
| stop_id | string | no | |
| updated_at | string (ISO 8601) | no | When these arrivals were computed (ARR-REQ-03/AC-3) |
| in_service | boolean | no | false outside service hours (ARR-REQ-05/AC-2) |
| service_starts_at | string (ISO 8601) | yes | Next service start when `in_service = false` (ARR-Q-04) |
| directions[].pattern_id | string | no | One entry per pattern serving the stop; empty array when none (ARR-REQ-11/AC-3) |
| directions[].route_id, direction, headsign_lo, headsign_en | | no | |
| directions[].arrivals[] | Arrival | no | 0–3 items, soonest first; empty when `in_service = false` |

```json
{ "stop_id": "S04", "updated_at": "2026-12-11T10:42:05+07:00", "in_service": true, "service_starts_at": null,
  "directions": [
    { "pattern_id": "L1-0", "route_id": "L1", "direction": 0, "headsign_lo": "…", "headsign_en": "Talat Sao",
      "arrivals": [
        { "source": "live", "eta_s": 280, "eta_min_s": 240, "eta_max_s": 360, "headway_s": null, "vehicle_id": "v-81f2", "data_age_s": 12 },
        { "source": "schedule", "eta_s": 900, "eta_min_s": 600, "eta_max_s": 1200, "headway_s": 600, "vehicle_id": null, "data_age_s": null } ] } ] }
```

Rules the web relies on (technical spec, step 6.2; ARR-REQ-05/AC-3):
- `arrivals` are ordered by `eta_min_s`, soonest first, and never describe the same bus twice.
- Schedule slot *k* (k = 1, 2, 3) covers `eta_min_s = (k − 1) × headway_s` to `eta_max_s = k × headway_s`,
  with `eta_s` at its middle.
- A live or report vehicle that arrives before the end of a slot replaces that slot; the remaining slots keep
  their positions. In the example the live bus (4–6 min) replaced slot 1 (0–10 min), so the next item is
  slot 2 (10–20 min).
- Headway changes inside the 3-slot horizon use the headway of the window each slot starts in.

### Errors
| HTTP status | Error code | When | Web behaviour | REQ |
|---|---|---|---|---|
| 404 | NOT_FOUND | Unknown stop id | "Stop not found" + link to stop list | ARR-REQ-11/AC-2 |
| 500 | INTERNAL | Unexpected failure | Last data + "Updated hh:mm"; if none, "could not load" + Try again | ARR-REQ-11/AC-1 |

## GET /patterns/:id/arrivals
- **Purpose:** the soonest arrival at every stop of one pattern, for the stop labels on the map
  (one request per pattern instead of one per stop) · **REQ:** ARR-REQ-15/AC-2, ARR-REQ-15/AC-5, ARR-Q-14
- **Access:** public
- **Rate limit:** none in MVP (built from the same in-memory arrivals as `GET /stops/:id/arrivals`).
  `Cache-Control: no-store`.
- **Idempotent:** yes

### Request
| In | Field | Type | Required | Validation | Notes |
|---|---|---|---|---|---|
| path | id | string | yes | 1–64 chars | pattern id |

### Response — 200
| Field | Type | Nullable | Notes |
|---|---|---|---|
| pattern_id | string | no | |
| updated_at | string (ISO 8601) | no | |
| in_service | boolean | no | false outside service hours; then every `next` is null |
| stops[].stop_id | string | no | Every stop of the pattern, in `seq` order |
| stops[].seq | integer | no | |
| stops[].next | Arrival | yes | The first item of that stop's arrivals for this pattern (same rules as `GET /stops/:id/arrivals`). UI label: "3–5 min" for `live` / `report`, "every ~X min" for `schedule` (ARR-D-10). null after the last departure |

```json
{ "pattern_id": "L1-0", "updated_at": "2026-12-11T10:42:05+07:00", "in_service": true,
  "stops": [
    { "stop_id": "S01", "seq": 1, "next": { "source": "schedule", "eta_s": 240, "eta_min_s": 0, "eta_max_s": 480, "headway_s": 480, "vehicle_id": null, "data_age_s": null } },
    { "stop_id": "S03", "seq": 3, "next": { "source": "live", "eta_s": 240, "eta_min_s": 180, "eta_max_s": 300, "headway_s": null, "vehicle_id": "v-81f2", "data_age_s": 12 } } ] }
```

Offline the web builds the same labels itself from the cached `headways` (ARR-D-05).

### Errors
| HTTP status | Error code | When | Web behaviour | REQ |
|---|---|---|---|---|
| 404 | NOT_FOUND | Unknown pattern id | Drop that pattern's labels; map still shows the line | ARR-REQ-11 |
| 500 | INTERNAL | Unexpected failure | Keep the last labels with "Updated hh:mm"; schedule labels from cached headways if none | ARR-REQ-11/AC-1 |

## GET /patterns/:id/vehicles
- **Purpose:** positions of live and report vehicles on one pattern, for the route diagram and maps · **REQ:** ARR-REQ-08/AC-2, ARR-REQ-08/AC-3, ARR-REQ-15/AC-1, ARR-REQ-17/AC-1
- **Access:** public
- **Rate limit:** none in MVP (from memory, `vehicles[pattern_id]`). `Cache-Control: no-store`.
- **Idempotent:** yes

### Request
| In | Field | Type | Required | Validation | Notes |
|---|---|---|---|---|---|
| path | id | string | yes | 1–64 chars | pattern id |

### Response — 200
| Field | Type | Nullable | Notes |
|---|---|---|---|
| pattern_id | string | no | |
| updated_at | string (ISO 8601) | no | |
| vehicles[].id | string | no | |
| vehicles[].source | `"live"` \| `"report"` | no | Schedule slots are never returned here |
| vehicles[].dist_m | integer | no | Distance along route; the web places it between stops |
| vehicles[].lat / lon | number | no | Point on the shape at `dist_m`, for the map |
| vehicles[].next_stop_seq | integer | yes | null after the last stop |
| vehicles[].data_age_s | integer | no | UI: "From riders N s ago" (ARR-REQ-17/AC-1) |
| vehicles[].next_stops[] | `{ stop_id, seq, eta_min_s, eta_max_s }` | no | The vehicle's next stops in order, at most 6, with the same ETA range the arrivals use. Empty after the last stop (ARR-REQ-17/AC-1, ARR-Q-14) |

```json
{ "pattern_id": "L1-0", "updated_at": "2026-12-11T10:42:05+07:00",
  "vehicles": [ { "id": "v-81f2", "source": "live", "dist_m": 4310, "lat": 17.99, "lon": 102.62, "next_stop_seq": 5, "data_age_s": 12,
      "next_stops": [ { "stop_id": "S05", "seq": 5, "eta_min_s": 180, "eta_max_s": 300 } ] } ] }
```

### Errors
| HTTP status | Error code | When | Web behaviour | REQ |
|---|---|---|---|---|
| 404 | NOT_FOUND | Unknown pattern id | "Route not found" + link to stop list | ARR-REQ-11/AC-2 |

## GET /alerts
- **Purpose:** alerts active now · **REQ:** ARR-REQ-14
- **Access:** public
- **Rate limit:** none (`Cache-Control: public, max-age=60`)
- **Idempotent:** yes

### Request
| In | Field | Type | Required | Validation | Notes |
|---|---|---|---|---|---|
| query | route_id | string | no | 1–64 chars | Only alerts for this route plus all-route alerts |

### Response — 200
| Field | Type | Nullable | Notes |
|---|---|---|---|
| alerts[].id | string | no | |
| alerts[].route_id | string | yes | null = all routes |
| alerts[].title_lo / title_en / body_lo / body_en | string | no | |
| alerts[].starts_at / ends_at | string (ISO 8601) | no / yes | ends_at null = until removed |

```json
{ "alerts": [ { "id": "a1", "route_id": null, "title_lo": "…", "title_en": "Detour on Lane Xang Ave",
  "body_lo": "…", "body_en": "…", "starts_at": "2026-12-11T06:00:00+07:00", "ends_at": "2026-12-11T18:00:00+07:00" } ] }
```

### Errors
| HTTP status | Error code | When | Web behaviour | REQ |
|---|---|---|---|---|
| 500 | INTERNAL | Unexpected failure | Hide the banner; no error shown | ARR-REQ-14 |

## WebSocket /ws
- **Purpose:** push arrivals and vehicle positions without reloading · **REQ:** ARR-REQ-06/AC-1, ARR-REQ-08/AC-2, ARR-REQ-15/AC-5
- **Access:** public · **Rate limit:** at most 10 subscriptions per connection; extra `sub` messages get an `error`
- **URL:** `VITE_WS_URL` (e.g. `wss://api.<domain>/ws`), not under `/api/v1`

### Client → server
| Message | Meaning |
|---|---|
| `{ "sub": "stop:<id>" }` | Receive `arrivals` for that stop |
| `{ "sub": "pattern:<id>" }` | Receive `vehicles` and `pattern_arrivals` for that pattern. The map home subscribes to every pattern (2 per route), the selected stop adds one `stop:` topic |
| `{ "unsub": "stop:<id>" }` / `{ "unsub": "pattern:<id>" }` | Stop receiving |

### Server → client
| Message | When | Body |
|---|---|---|
| `{ "type": "arrivals", "data": <GET /stops/:id/arrivals body> }` | Right after `sub`, then whenever that stop's arrivals change | as REST |
| `{ "type": "vehicles", "data": <GET /patterns/:id/vehicles body> }` | Right after `sub`, then whenever a vehicle on the pattern moves | as REST |
| `{ "type": "pattern_arrivals", "data": <GET /patterns/:id/arrivals body> }` | Right after `sub`, then whenever any stop label of the pattern changes (at most once every 5 s) | as REST |
| `{ "type": "error", "code": "NOT_FOUND" \| "VALIDATION_FAILED" \| "TOO_MANY_SUBSCRIPTIONS", "topic": "…" }` | Bad or unknown topic, or over the limit | |

The server pings every 30 s; the web treats 2 missed pings or a close as a drop and switches to
`GET` every 20 s, retrying the socket with back-off (ARR-REQ-06/AC-2).

## Changelog
- 2026-12-11 — Draft created
- 2026-12-11 — Offline headways confirmed (ARR-D-05); In Review
- 2026-12-11 — Map-first additions: `GET /patterns/:id/arrivals` + `pattern_arrivals` message, `vehicles[].next_stops[]`, `stops[].typical_s` (ARR-Q-14, ARR-Q-15)
- 2026-12-11 — Approved at G1 (PR #1)
- 2026-12-11 — Error body accepted (ARR-Q-07 → ADR-0003); back to In Review
- 2026-12-11 — Approved at G2 (PR #2)


