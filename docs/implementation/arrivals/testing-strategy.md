---
title: Testing Strategy — Arrivals at a stop
feature: arrivals
key: ARR
doc_type: testing-strategy
status: Approved            # Draft | In Review | Approved | Superseded
owner: Claude Code
approver: Doe-P
approved_in: https://github.com/Doe-P/vientiane-brt/pull/3             # PR link
updated: 2026-12-11
related: [task-breakdown.md, qa-test-cases.md, api-mapping.md, ADR-0006]
---

# Testing Strategy — Arrivals at a stop

Tools follow ADR-0006: `bun test` for apps/api and packages/shared, Vitest + Testing Library for apps/web.
Paths follow ADR-0004.

## 1. Automated tests
| Workspace | What to test | Where | Tools |
|---|---|---|---|
| Shared | Schedule slots, merge rules, service window, Vientiane time, direct pattern, walk/ride minutes (the core rules: written test-first, technical spec "การทดสอบอัตโนมัติ") | `packages/shared/src/*.test.ts` | `bun test` |
| API service / live | Network load and `typical_s`, ETA from segment times (median/p90, pro-rata, freshness bands), tick diff, GTFS import checks | `apps/api/src/modules/*/service.test.ts`, `apps/api/src/live/*.test.ts`, `modules/network/import.test.ts` | `bun test` |
| API schemas / config | Validation limits (id 1–64, lat/lon ranges, limit 1–10), config refuses missing env and `DEV_FAKE_VEHICLES` in production | next to the file | `bun test` |
| API routes | Status, body shape, cache headers, each documented error (`app.handle(new Request(...))`) | `apps/api/src/modules/*/index.test.ts`, `apps/api/src/index.test.ts` | `bun test` |
| API WebSocket | Snapshot on sub, push after tick, 10-topic limit, errors, throttle (real Bun server on port 0) | `apps/api/src/ws/hub.test.ts` | `bun test` |
| DB | LineString custom type; migration smoke test (skipped without `DATABASE_URL`) | `apps/api/src/db/*.test.ts` | `bun test` + Docker PostGIS |
| Web logic | `errorCode()`, socket fallback/back-off/visibility (fake timers), offline slots, storage, selection priority, trip builder, map GeoJSON builder, i18n key parity and banned words | next to the file | Vitest |
| Web components | Badge, ArrivalRow text rules, StopDetails states, StopPicker search, WhereTo, InstallCard, AlertBanner | next to the file | Vitest + Testing Library (jsdom; maplibre mocked) |

Error paths: every row of the Errors table in api-mapping.md.

| Error (api-mapping.md) | API test | Web test / manual TC |
|---|---|---|
| 404 NOT_FOUND (stop) | `modules/network/index.test.ts`, `modules/arrivals/index.test.ts` | `pages/StopPage.test.tsx`; ARR-TC-35 |
| 404 NOT_FOUND (pattern) | `modules/network/index.test.ts`, `modules/arrivals/index.test.ts` | `pages/RoutePage.test.tsx`; ARR-TC-35 |
| 404 NOT_FOUND on `/patterns/:id/arrivals` | `modules/arrivals/index.test.ts` | `features/arrivals/LiveMap.test.tsx` (labels dropped) |
| 400 VALIDATION_FAILED (`/stops/nearby`) | `modules/network/index.test.ts` | `features/arrivals/useSelectedStop.test.ts` (falls back to list) |
| 400 VALIDATION_FAILED (bad id) | `modules/network/index.test.ts` | `pages/StopPage.test.tsx` (treated as not found) |
| 500 INTERNAL (network endpoints) | `apps/api/src/index.test.ts` (thrown error → 500 body) | `lib/api.test.ts`; ARR-TC-34 |
| 500 INTERNAL (arrivals endpoints) | `modules/arrivals/index.test.ts` (service throws) | `features/arrivals/StopDetails.test.tsx` (last data kept / error card); ARR-TC-34 |
| 500 INTERNAL (`/alerts`) | `modules/alerts/index.test.ts` | `features/arrivals/AlertBanner.test.tsx` (hidden) |
| WS error NOT_FOUND / VALIDATION_FAILED | `ws/hub.test.ts` | `lib/ws.test.ts` (topic dropped, polling continues) |
| WS error TOO_MANY_SUBSCRIPTIONS | `ws/hub.test.ts` | `lib/ws.test.ts` (refcount keeps ≤ 10) |
| Network lost | — | `lib/offline.test.ts`; ARR-TC-29 |
| Socket drop | — | `lib/ws.test.ts`; ARR-TC-18 |
| Timeout (10 s) | — | `lib/api.test.ts` (AbortError → `NETWORK`); ARR-TC-30 |
| Unparsable response | — | `lib/api.test.ts` (HTML body → `NETWORK`) |

A bug fix needs a test that fails on the commit before the fix.

## 2. Manual QA
- Environment:
  - **local** for anything that needs live vehicles. Feature `ride` has not shipped, so the API runs with
    `DEV_FAKE_VEHICLES=L1-0` (ARR-T-07), which is refused in production.
  - **local** also for alerts inserted by SQL and for fake-clock cases.
  - **production** (HTTPS) for install, offline and real-network checks.
- Browsers and viewports:
  - Chrome on Android at about 375 px.
  - Safari on iOS, including one older iPhone (requirements §5).
  - Desktop Chrome at 1440 px.
  - The installed PWA on Android and iOS.
- Network: normal, DevTools "Slow 3G" (ARR-REQ-09/AC-3), and offline / airplane mode (ARR-REQ-09,
  ARR-REQ-15/AC-6).
- Account and data state: no accounts. Clear site data for first-visit cases. Line 1 placeholder data comes
  from `bun run import:gtfs apps/api/fixtures/gtfs-line1` (ARR-T-04).
- Permissions: location allowed, denied and never asked. A mocked position comes from DevTools → Sensors.
- Language: every case in Lao (default). The ARR-REQ-10 cases also run in English. Lao at 200% browser text
  size on the stop page and Home (requirements §5).

## 3. Test data & accounts
- The GTFS fixture `apps/api/fixtures/gtfs-line1/` (ARR-T-04) holds:
  - Line 1, both directions, about 20 placeholder stops;
  - headways from 06:00 to 22:00;
  - `segment_times.csv`;
  - stop `S99`, which no pattern serves.
  It is used by the API tests and local QA. Real stops come with ARR-Q-01.
- Fake vehicles: `DEV_FAKE_VEHICLES` (local only).
- Alerts: SQL insert snippets are in the TC preconditions (local DB only).
- No accounts or credentials, and no `.env*` files are committed. Local env values are in the README of
  ARR-T-01.

## 4. Requirement coverage
One row per acceptance criterion in requirements.md. Every **Must** criterion has a task and a test.

| REQ / AC | Priority | Task | Automated (test file) | Manual (TC IDs) |
|---|---|---|---|---|
| ARR-REQ-01/AC-1 | Must | ARR-T-14 | `apps/web/src/pages/HomePage.test.tsx` | ARR-TC-01 |
| ARR-REQ-01/AC-2 | Must | ARR-T-14 | `apps/web/src/features/arrivals/useSelectedStop.test.ts` | ARR-TC-02 |
| ARR-REQ-01/AC-3 | Must | ARR-T-14 | `apps/web/src/pages/HomePage.test.tsx` | ARR-TC-03 |
| ARR-REQ-01/AC-4 | Must | ARR-T-14 | `apps/web/src/features/arrivals/useSelectedStop.test.ts` | ARR-TC-04 |
| ARR-REQ-02/AC-1 | Must | ARR-T-14 | `apps/web/src/features/arrivals/StopSheet.test.tsx` | ARR-TC-05 |
| ARR-REQ-02/AC-2 | Must | ARR-T-14 | `apps/web/src/features/arrivals/StopSheet.test.tsx` | ARR-TC-06 |
| ARR-REQ-03/AC-1 | Must | ARR-T-07, ARR-T-12 | `apps/api/src/modules/arrivals/index.test.ts` | ARR-TC-07 |
| ARR-REQ-03/AC-2 | Must | ARR-T-12 | `apps/web/src/features/arrivals/ArrivalRow.test.tsx` | ARR-TC-08 (auto) |
| ARR-REQ-03/AC-3 | Must | ARR-T-12 | `apps/web/src/features/arrivals/StopDetails.test.tsx` | ARR-TC-09 |
| ARR-REQ-04/AC-1 | Must | ARR-T-10 | `apps/web/src/components/Badge.test.tsx` | ARR-TC-10 (auto) |
| ARR-REQ-04/AC-2 | Must | ARR-T-10 | `apps/web/src/components/Badge.test.tsx` | ARR-TC-11 (auto) |
| ARR-REQ-04/AC-3 | Must | ARR-T-10 | `apps/web/src/components/Badge.test.tsx` | ARR-TC-12 |
| ARR-REQ-04/AC-4 | Must | ARR-T-10 | `apps/web/src/components/Badge.test.tsx` | ARR-TC-13 |
| ARR-REQ-05/AC-1 | Must | ARR-T-05, ARR-T-12 | `packages/shared/src/schedule.test.ts` | ARR-TC-14 |
| ARR-REQ-05/AC-2 | Must | ARR-T-05, ARR-T-12 | `packages/shared/src/schedule.test.ts` | ARR-TC-15 |
| ARR-REQ-05/AC-3 | Must | ARR-T-05, ARR-T-07 | `packages/shared/src/arrivals.test.ts` | ARR-TC-16 (auto) |
| ARR-REQ-06/AC-1 | Must | ARR-T-09, ARR-T-11 | `apps/api/src/ws/hub.test.ts; apps/web/src/lib/ws.test.ts` | ARR-TC-17 |
| ARR-REQ-06/AC-2 | Must | ARR-T-11 | `apps/web/src/lib/ws.test.ts` | ARR-TC-18 |
| ARR-REQ-06/AC-3 | Must | ARR-T-11 | `apps/web/src/lib/ws.test.ts` | ARR-TC-19 |
| ARR-REQ-07/AC-1 | Must | ARR-T-14 | `apps/web/src/features/arrivals/LocationReason.test.tsx` | ARR-TC-20 |
| ARR-REQ-07/AC-2 | Must | ARR-T-06, ARR-T-14 | `apps/api/src/modules/network/index.test.ts` | ARR-TC-21 |
| ARR-REQ-07/AC-3 | Must | ARR-T-14 | `apps/web/src/features/arrivals/LocationReason.test.tsx` | ARR-TC-22 |
| ARR-REQ-07/AC-4 | Must | ARR-T-14 | `apps/web/src/features/arrivals/StopPicker.test.tsx` | ARR-TC-23 |
| ARR-REQ-08/AC-1 | Must | ARR-T-17 | `apps/web/src/pages/RoutePage.test.tsx` | ARR-TC-24 |
| ARR-REQ-08/AC-2 | Must | ARR-T-17 | `apps/web/src/features/arrivals/RouteDiagram.test.tsx` | ARR-TC-25 |
| ARR-REQ-08/AC-3 | Must | ARR-T-17 | `apps/web/src/pages/RoutePage.test.tsx` | ARR-TC-26 |
| ARR-REQ-08/AC-4 | Must | ARR-T-17 | `apps/web/src/features/arrivals/RouteDiagram.test.tsx` | ARR-TC-27 |
| ARR-REQ-09/AC-1 | Must | ARR-T-19 | `apps/web/src/lib/offline.test.ts` | ARR-TC-28 |
| ARR-REQ-09/AC-2 | Must | ARR-T-11, ARR-T-12 | `apps/web/src/lib/offline.test.ts` | ARR-TC-29 |
| ARR-REQ-09/AC-3 | Must | ARR-T-12, ARR-T-14 | `apps/web/src/pages/StopPage.test.tsx` | ARR-TC-30 |
| ARR-REQ-10/AC-1 | Must | ARR-T-10 | `apps/web/src/lib/i18n.test.ts` | ARR-TC-31 |
| ARR-REQ-10/AC-2 | Must | ARR-T-10 | `apps/web/src/lib/i18n.test.ts` | ARR-TC-32 |
| ARR-REQ-10/AC-3 | Must | ARR-T-10 | `apps/web/src/lib/i18n.test.ts (keys scan)` | ARR-TC-33 |
| ARR-REQ-11/AC-1 | Must | ARR-T-12 | `apps/web/src/pages/StopPage.test.tsx` | ARR-TC-34 |
| ARR-REQ-11/AC-2 | Must | ARR-T-06, ARR-T-12, ARR-T-17 | `apps/api/src/modules/network/index.test.ts` | ARR-TC-35 |
| ARR-REQ-11/AC-3 | Must | ARR-T-07, ARR-T-12 | `apps/api/src/modules/arrivals/index.test.ts` | ARR-TC-36 |
| ARR-REQ-12/AC-1 | Must | ARR-T-19 | — (manual only: OS install UI) | ARR-TC-37 |
| ARR-REQ-12/AC-2 | Must | ARR-T-19 | `apps/web/src/features/arrivals/InstallCard.test.tsx` | ARR-TC-38 |
| ARR-REQ-13/AC-1 | Should | ARR-T-12, ARR-T-14 | `apps/web/src/lib/storage.test.ts` | ARR-TC-39 |
| ARR-REQ-13/AC-2 | Should | ARR-T-12, ARR-T-14 | `apps/web/src/lib/storage.test.ts` | ARR-TC-40 |
| ARR-REQ-14/AC-1 | Should | ARR-T-08, ARR-T-18 | `apps/api/src/modules/alerts/index.test.ts` | ARR-TC-41 |
| ARR-REQ-14/AC-2 | Should | ARR-T-08, ARR-T-18 | `apps/api/src/modules/alerts/index.test.ts` | ARR-TC-42 |
| ARR-REQ-15/AC-1 | Must | ARR-T-13 | `apps/web/src/features/arrivals/LiveMap.test.tsx` | ARR-TC-43 |
| ARR-REQ-15/AC-2 | Must | ARR-T-07, ARR-T-13 | `apps/web/src/features/arrivals/LiveMap.test.tsx` | ARR-TC-44 |
| ARR-REQ-15/AC-3 | Must | ARR-T-13 | `apps/web/src/features/arrivals/MapLegend.test.tsx` | ARR-TC-45 |
| ARR-REQ-15/AC-4 | Must | ARR-T-14 | `apps/web/src/features/arrivals/useSelectedStop.test.ts` | ARR-TC-46 |
| ARR-REQ-15/AC-5 | Must | ARR-T-09, ARR-T-13 | `apps/web/src/features/arrivals/LiveMap.test.tsx` | ARR-TC-47 |
| ARR-REQ-15/AC-6 | Must | ARR-T-13, ARR-T-19 | `apps/web/src/features/arrivals/LiveMap.test.tsx` | ARR-TC-48 |
| ARR-REQ-16/AC-1 | Must | ARR-T-14 | `apps/web/src/features/arrivals/StopSheet.test.tsx` | ARR-TC-49 |
| ARR-REQ-16/AC-2 | Must | ARR-T-14 | `apps/web/src/features/arrivals/StopSheet.test.tsx` | ARR-TC-50 |
| ARR-REQ-16/AC-3 | Must | ARR-T-14 | `apps/web/src/features/arrivals/StopSheet.test.tsx` | ARR-TC-51 |
| ARR-REQ-17/AC-1 | Should | ARR-T-07, ARR-T-15 | `apps/api/src/live/eta.test.ts` | ARR-TC-52 |
| ARR-REQ-17/AC-2 | Should | ARR-T-13 | `apps/web/src/features/arrivals/LiveMap.test.tsx` | ARR-TC-53 (auto) |
| ARR-REQ-18/AC-1 | Must | ARR-T-16 | `apps/web/src/features/arrivals/WhereTo.test.tsx` | ARR-TC-54 |
| ARR-REQ-18/AC-2 | Must | ARR-T-05, ARR-T-16 | `packages/shared/src/route.test.ts` | ARR-TC-55 |
| ARR-REQ-18/AC-3 | Must | ARR-T-16 | `apps/web/src/features/arrivals/WhereTo.test.tsx` | ARR-TC-56 |
| ARR-REQ-18/AC-4 | Must | ARR-T-16 | `packages/shared/src/route.test.ts` | ARR-TC-57 |
| ARR-REQ-18/AC-5 | Must | ARR-T-16 | `apps/web/src/features/arrivals/WhereTo.test.tsx` | ARR-TC-58 |

## 5. Gates
From ADR-0006, set by ARR-T-01:
- `bun run lint`: 0 errors, no new warnings.
- `bun run typecheck`: 0 errors.
- `bun run test`: all pass, judged per workspace.
- `bun run build`: every workspace builds.

## Changelog
- 2026-12-11 — Draft created; In Review (G3)
- 2026-12-11 — Approved at G3 (PR #3)
