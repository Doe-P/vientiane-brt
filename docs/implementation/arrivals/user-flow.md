---
title: User Flow — Arrivals at a stop
feature: arrivals
key: ARR
doc_type: user-flow
status: Approved            # Draft | In Review | Approved | Superseded
owner: Claude Code
approver: Doe-P
approved_in: https://github.com/Doe-P/vientiane-brt/pull/1             # PR link
updated: 2026-12-11
related: [requirements.md, api-spec.md, docs/diagrams/02-check-arrivals.sequence.html]
---

# User Flow — Arrivals at a stop

## Entry points & preconditions
- From: app URL or installed PWA (`/`), a saved or shared stop link (`/stop/:id`), a route link (`/route/:id`).
- Preconditions: none. No login. Location permission is optional and asked only from "Find stops near me".

`REQ` columns take `ARR-REQ-NN` or, when a step proves one criterion, `ARR-REQ-NN/AC-N`.

## Main flow — first visit, location allowed
| Step | Screen (route path) | User action | System response | REQ |
|---|---|---|---|---|
| 1 | Home (`/`) | Opens the app | Shows, in Lao, "Find stops near me" and the stop list; no sign-up or tutorial | ARR-REQ-01/AC-1, ARR-REQ-01/AC-3, ARR-REQ-10/AC-1 |
| 2 | Home (`/`) | Taps "Find stops near me" | Shows the one-line reason, then the browser permission prompt | ARR-REQ-07/AC-1 |
| 3 | Home (`/`) | Allows location | Lists the 5 nearest stops with walking distance; selects the nearest | ARR-REQ-07/AC-2, ARR-REQ-01/AC-4 |
| 4 | Home (`/`) | — | Shows the next bus of each direction: headsign, minutes as the largest text, source badge | ARR-REQ-02/AC-1, ARR-REQ-04 |
| 5 | Stop (`/stop/:id`) | Taps the stop | Shows up to 3 arrivals per direction with ETA ranges, badges and "Updated hh:mm" | ARR-REQ-02/AC-2, ARR-REQ-03 |
| 6 | Stop (`/stop/:id`) | Keeps the page open | Arrivals update within 5 s of new data, no reload | ARR-REQ-06/AC-1 |
| 7 | Stop (`/stop/:id`) | Taps "Save stop" | Stop appears in "My stops" on home | ARR-REQ-13/AC-1 |

## Main flow — returning visit
| Step | Screen (route path) | User action | System response | REQ |
|---|---|---|---|---|
| 1 | Home (`/`) | Opens the app | Shows the last-used stop's arrivals at once, without a location prompt; "Change stop" and "My stops" visible | ARR-REQ-01/AC-2 |
| 2 | Route (`/route/:id`) | Taps the route name | Vertical diagram of one direction with live/report buses; direction toggle | ARR-REQ-08/AC-1, ARR-REQ-08/AC-2 |
| 3 | Route (`/route/:id`) | Opens the "Map" tab | Map with shape, stops and the same buses | ARR-REQ-08/AC-3 |
| 4 | Stop (`/stop/:id`) | Taps a stop on the diagram or map | Opens that stop page | ARR-REQ-08/AC-4 |

## Main flow — map first (v2, ARR-D-09)
Supersedes the Home steps above; the Stop and Route pages stay.

| Step | Screen (route path) | User action | System response | REQ |
|---|---|---|---|---|
| 1 | Home map (`/`) | Opens the app | Live map with lines, stops (name + soonest arrival) and buses; legend; sheet: "Tap a stop…", "Find stops near me", "See all stops" | ARR-REQ-15/AC-1…4, ARR-REQ-01/AC-1 |
| 2 | Home map (`/`) | Taps "Find stops near me" (or returns with location on) | Nearest stop selected; sheet shows next bus per direction, minutes largest | ARR-REQ-07, ARR-REQ-15/AC-4, ARR-REQ-02/AC-1 |
| 3 | Home map (`/`) | Taps another stop on the map | Stop highlighted; sheet shows its name, lines, walking distance, next bus per direction | ARR-REQ-16/AC-1 |
| 4 | Stop (`/stop/:id`) | Drags the sheet up / "See all times" | Full stop information: 3 arrivals per direction, alerts, Save | ARR-REQ-16/AC-2, ARR-REQ-03 |
| 5 | Home map (`/`) | Taps a bus | Sheet: line, headsign, source + data age, next stops with ETAs | ARR-REQ-17/AC-1 |

## Main flow — "Where to?" (v2, ARR-D-11)
| Step | Screen (route path) | User action | System response | REQ |
|---|---|---|---|---|
| 1 | Where to (overlay on `/`) | Taps "Where to?" and types | Matching destination stops with their line; "From: stop near me" | ARR-REQ-18/AC-1, AC-5 |
| 2 | Where to result (overlay on `/`) | Picks a destination | Walk → board (line + bus sign + next bus) → get off; total; map highlights the ride | ARR-REQ-18/AC-2, AC-3 |
| 3 | Where to result | Destination not on a direct line | "No single BRT line goes to …" + "View all lines" | ARR-REQ-18/AC-4 |

## Alternative & error flows
| Trigger | Behaviour | REQ |
|---|---|---|
| Location denied or unavailable | Message "Location is off"; stop list (grouped by route, searchable) stays usable | ARR-REQ-07/AC-3, ARR-REQ-07/AC-4 |
| No live or report data for a slot | Slot shows "Schedule — every ~X min" with the Schedule badge | ARR-REQ-05/AC-1 |
| Outside service hours (before 06:00 / after 22:00) | "No buses running now — service starts at 06:00" | ARR-REQ-05/AC-2 |
| Live connection drops | Refresh every 20 s silently; show "Updated hh:mm" in warning style only when data is older than 2 min | ARR-REQ-06/AC-2 |
| App returns from background | Refresh arrivals at once | ARR-REQ-06/AC-3 |
| Network lost | Banner "No signal — showing schedule times"; routes, stops and diagram from the device; schedule slots only | ARR-REQ-09/AC-1, ARR-REQ-09/AC-2 |
| Slow network (3G) | Stop name and loading state first, never a blank page | ARR-REQ-09/AC-3 |
| Arrivals request fails, nothing cached | "Arrivals could not load" + "Try again" | ARR-REQ-11/AC-1 |
| Unknown stop or route id in the link | "Stop not found" with a link to the stop list | ARR-REQ-11/AC-2 |
| No pattern serves the stop now | "No BRT route serves this stop at the moment" | ARR-REQ-11/AC-3 |
| Active alert for the route | Banner with the alert title; tap opens the full text | ARR-REQ-14/AC-1 |
| Language switch | All text, stop names and headsigns switch; choice kept | ARR-REQ-10/AC-2 |
| Session expired | Not applicable: no login | — |
| Timeout / unknown result after submit | Not applicable: read-only feature | — |

## Diagram

```mermaid
flowchart TD
  A[Open app /] --> B{Last-used stop saved?}
  B -- yes --> H[Home: next bus per direction]
  B -- no --> C[Home: Find stops near me + stop list]
  C -- tap near me --> D[One-line reason, then permission prompt]
  D -- allowed --> E[5 nearest stops, nearest selected] --> H
  D -- denied --> F[Location is off: use stop list]
  C -- pick from list --> H
  F --> H
  H -- tap stop --> S[Stop page: 3 arrivals per direction]
  H -- tap route --> R[Route page: diagram / map]
  R -- tap stop --> S
  S -- live update or 20 s refresh --> S
  S -- offline --> O[No signal: schedule slots only]
```

Detailed request sequence: `docs/diagrams/02-check-arrivals.sequence.html`.

## Changelog
- 2026-12-11 — Draft created
- 2026-12-11 — In Review
- 2026-12-11 — Map-first (v2) and "Where to?" flows added
- 2026-12-11 — Approved at G1 (PR #1)
