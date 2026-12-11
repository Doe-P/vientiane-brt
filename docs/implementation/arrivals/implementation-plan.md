---
title: Implementation Plan — Arrivals at a stop
feature: arrivals
key: ARR
doc_type: implementation-plan
status: Approved            # Draft | In Review | Approved | Superseded
owner: Claude Code
approver: Doe-P
approved_in: https://github.com/Doe-P/vientiane-brt/pull/3             # PR link
updated: 2026-12-11
related: [task-breakdown.md, testing-strategy.md, qa-test-cases.md, architecture.md, ADR-0006]
---

# Implementation Plan — Arrivals at a stop

Questions raised while planning go to Open questions in requirements.md (`Blocks: G3` unless they can wait).

## 1. Scope
- **In scope:**
  - ARR-REQ-01 … ARR-REQ-18 (Must and Should).
  - The monorepo scaffold and the first migrations (ARR-D-20).
  - The GTFS import script (ARR-D-21).
  - Line 1 only (ARR-D-18).
- **Out of scope:**
  - Feature `ride`, which writes live and report vehicles. Until it ships, every arrival in production is a
    schedule slot, and QA uses `DEV_FAKE_VEHICLES` locally.
  - Feature `admin` (alerts authoring, GTFS upload).
  - Line 2 (ARR-D-18).
  - Real stop data (ARR-Q-01, Blocks G4).
  - Push notifications.
  - **VPS, Caddy and deploy.** This is a separate `chore` issue from `main`, needed before G4 production
    checks (§3).

## 2. Approach
The phases follow the architecture layers (architecture.md §2–3), bottom-up, so each PR can be tested on
its own:

1. **Foundation:** ARR-T-01 scaffold and gates, ARR-T-02 web skeleton, ARR-T-03 schema, ARR-T-04 import.
   After this, `bun run dev` serves an empty app on Line 1 data.
2. **Rules:** ARR-T-05, the shared pure functions, written test-first (technical spec). Everything else
   depends on them being right.
3. **API:** ARR-T-06 network, ARR-T-07 live state and arrivals, ARR-T-08 alerts, ARR-T-09 WebSocket.
   After this, all of api-spec.md is served and covered by route tests.
4. **Web core:** ARR-T-10 components, ARR-T-11 data layer, ARR-T-12 stop page. The first usable passenger
   screen; it also works offline.
5. **Map-first Home:** ARR-T-13 map, ARR-T-14 Home sheet, ARR-T-15 bus sheet, ARR-T-16 "Where to?".
6. **Rest:** ARR-T-17 route page, ARR-T-18 alerts UI, ARR-T-19 PWA caching and install.

Each task: issue → handoff → implementer → `/doe-review` → PR into `feature/impl-arrivals`
(docs/README.md).

## 3. Sequencing & dependencies
| Phase | Tasks | Depends on (task / backend deploy / decision) |
|---|---|---|
| 1 Foundation | ARR-T-01 → ARR-T-02, ARR-T-03 → ARR-T-04 | ADR-0001 … 0006; ARR-D-20, ARR-D-21 |
| 2 Rules | ARR-T-05 | ARR-T-01 (can run in parallel with T-02 … T-04) |
| 3 API | ARR-T-06 → ARR-T-07 → ARR-T-09; ARR-T-08 | ARR-T-03, ARR-T-05 |
| 4 Web core | ARR-T-10, ARR-T-11 → ARR-T-12 | ARR-T-02, ARR-T-05, ARR-T-09 |
| 5 Map-first Home | ARR-T-13 → ARR-T-14 → ARR-T-15, ARR-T-16 | ARR-T-11, ARR-T-12 |
| 6 Rest | ARR-T-17, ARR-T-18, ARR-T-19 | ARR-T-08, ARR-T-13, ARR-T-14 |
| G4 production checks | QA TCs with Env "production" (install, offline on real networks) | Deploy chore from `main` (VPS, Docker Compose, Caddy, Cloudflare Pages), merged into the feature branch; ARR-Q-01 real stops; ARR-Q-09 Lao review |

Parallel work is possible: after ARR-T-05, the API phase and ARR-T-10 can go side by side.

## 4. Delivery risks & mitigation
| Risk | Impact | Mitigation |
|---|---|---|
| ARR-T-01 and ARR-T-02 are larger than M (config files) | Long first PRs to review | Accepted at G3 (task-breakdown.md note); the reviewer checks config against ADR-0006 and ADR-0004 |
| Two implementers (Cursor, OpenCode CLI) | Style drift between PRs | Each Issue names one implementer (label); the handoff and `/doe-review` hold both to the same AGENTS.md rules |
| No live data until feature `ride` | Live paths only tested with fake vehicles | `DEV_FAKE_VEHICLES` (local only) plus unit tests; ride's own G4 re-tests the live TCs |
| Real stops and Lao review late (ARR-Q-01, ARR-Q-09, Blocks G4) | G4 blocked | Track both as issues outside the code tasks; placeholder data keeps development moving |
| Deploy chore not done before G4 | Production TCs cannot run | Plan the deploy chore in parallel with phase 3 |
| MapLibre on older iPhones | Map slow or blank | Check an older iPhone in ARR-T-13's manual check; the stop page works without the map |

## 5. Definition of done
- Every issue PR merged into `feature/impl-arrivals`, and the feature PR into `main` approved at G4
- Every acceptance criterion verified (Testing Strategy section 4 and QA test cases)
- Quality gates in AGENTS.md pass
- Translations complete (lo,en); docs updated in the same PRs

## Changelog
- 2026-12-11 — Draft created; In Review (G3)
- 2026-12-11 — Approved at G3 (PR #3)
