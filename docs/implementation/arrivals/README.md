---
title: Arrivals at a stop
feature: arrivals
key: ARR
doc_type: feature-readme
owner: Claude Code
updated: 2026-12-11
---

# Arrivals at a stop (`ARR`)

> A passenger opens the app and sees when the next buses reach their stop, for each direction, with an
> ETA range and a badge saying whether it comes from live riders, a recent report or the schedule. Also
> covers finding a stop, the route diagram and map with live buses, offline behaviour, saved stops and
> alert banners. Ride mode and reports are feature `ride`. Domain terms follow `CONTEXT.md`.

**Code:** web `apps/web/<pages / components>` (TODO: folders after scaffold) · API `apps/api` module for arrivals (layout decided at G2) · **Tests:** next to the code (`*.test.ts`) · **Glossary:** `CONTEXT.md`

## Documents
| Document | Status | Approved in |
|---|---|---|
| [Requirements](requirements.md) | Approved | [PR #1](https://github.com/Doe-P/vientiane-brt/pull/1), [PR #2](https://github.com/Doe-P/vientiane-brt/pull/2), [PR #3](https://github.com/Doe-P/vientiane-brt/pull/3) |
| [API Spec](api-spec.md) | Approved | [PR #1](https://github.com/Doe-P/vientiane-brt/pull/1), [PR #2](https://github.com/Doe-P/vientiane-brt/pull/2) |
| [User Flow](user-flow.md) | Approved | [PR #1](https://github.com/Doe-P/vientiane-brt/pull/1) |
| [UI/UX Spec](ui-ux-spec.md) | Approved (FigCraft file [`design/arrivals.figcraft`](design/arrivals.figcraft): v2 map-first + v1 Stop/Route frames, clickable prototypes) | [PR #1](https://github.com/Doe-P/vientiane-brt/pull/1), [PR #2](https://github.com/Doe-P/vientiane-brt/pull/2) |
| [Architecture](architecture.md) | Approved | [PR #2](https://github.com/Doe-P/vientiane-brt/pull/2), [PR #26](https://github.com/Doe-P/vientiane-brt/pull/26) |
| [API Mapping](api-mapping.md) | Approved | [PR #2](https://github.com/Doe-P/vientiane-brt/pull/2) |
| ADRs: [0001](../../decisions/adr/0001-drizzle-orm-for-postgres.md), [0002](../../decisions/adr/0002-elysia-typebox-validation.md), [0003](../../decisions/adr/0003-error-body-and-handler.md), [0004](../../decisions/adr/0004-module-and-folder-layout.md), [0005](../../decisions/adr/0005-config-module.md), [0006](../../decisions/adr/0006-eslint-prettier-vitest.md) | Accepted | [PR #2](https://github.com/Doe-P/vientiane-brt/pull/2) |
| [Implementation Plan](implementation-plan.md) | Approved | [PR #3](https://github.com/Doe-P/vientiane-brt/pull/3) |
| [Task Breakdown](task-breakdown.md) | Approved | [PR #3](https://github.com/Doe-P/vientiane-brt/pull/3), [PR #26](https://github.com/Doe-P/vientiane-brt/pull/26) |
| [Testing Strategy](testing-strategy.md) | Approved | [PR #3](https://github.com/Doe-P/vientiane-brt/pull/3) |
| [QA Test Cases](qa-test-cases.md) | Approved (QA agreed 2026-12-11) | [PR #3](https://github.com/Doe-P/vientiane-brt/pull/3) |

## Traceability
| Requirement | Design (Arch / ADR) | Task | Issue | Handoff | PR | Test cases | Result |
|---|---|---|---|---|---|---|---|
| ARR-REQ-01 … ARR-REQ-18 | architecture.md §2, api-mapping.md; ADR-0001 … 0006 | ARR-T-01 … T-19 (per AC: testing-strategy.md §4) | #4 … #22 (ARR-T-NN = #NN+3) | — | — | ARR-TC-01 … 58 | — |

## Changelog
- 2026-12-11 — Folder created
- 2026-12-11 — UI/UX spec and FigCraft design added
- 2026-12-11 — Map-first redesign (v2) and "Where to?"
- 2026-12-11 — G1 approved (PR #1)
- 2026-12-11 — G2 started: architecture, API mapping, ADR-0001 … 0005
- 2026-12-11 — G2 approved (PR #2)
- 2026-12-11 — G3 started: implementation plan, 19 tasks, testing strategy, QA test cases (ARR-TC-01 … 58), ADR-0006
- 2026-12-11 — G3 approved (PR #3), QA agreed
- 2026-12-11 — Issues #4 … #22 created for ARR-T-01 … T-19
