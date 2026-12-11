# ADR-0004: API module files and web folder layout

- **Status:** Accepted
- **Date:** 2026-12-11
- **Deciders:** Doe-P, Claude Code (author)
- **Accepted in:** https://github.com/Doe-P/vientiane-brt/pull/2 (G2 approved 2026-12-11)
- **Related:** feature `arrivals` (G2); ADR-0001, ADR-0002, ADR-0003, ADR-0005

## Context
- AGENTS.md leaves the following as TODO: "one Elysia plugin per feature in `<API feature module root><feature>/`",
  "files per API module (G2 decision)", the web pages and shared components folders, the translation path
  and the theme tokens file.
- No code exists yet; `arrivals` is the first feature to be built.

## Decision
**API (`apps/api/src/`)**
| Path | Contents |
|---|---|
| `index.ts` | Creates the app, registers onError (ADR-0003), mounts every module under `/api/v1`, mounts `/ws`, starts jobs, exports `type App` |
| `config.ts` | The only place that reads `Bun.env` (ADR-0005) |
| `modules/<module>/index.ts` | The Elysia plugin: routes only, no logic |
| `modules/<module>/service.ts` | Logic and DB access for the module |
| `modules/<module>/schemas.ts` | `t` schemas (ADR-0002) |
| `modules/<module>/*.test.ts` | Unit tests next to the file; `index.test.ts` holds route tests (`app.handle(new Request(...))`) |
| `db/` | `client.ts`, `schema.ts`, `types.ts` (ADR-0001) |
| `lib/` | Cross-module helpers: `errors.ts`, `schemas.ts`, `time.ts` |
| `live/` | In-memory live state and its timer (no DB per request) |
| `ws/` | WebSocket hub: topics, subscription limit, publish |
| `jobs/` | Scheduled jobs (03:00 segment times, 02:00 backup) |

A module is a feature or a domain area that several features share. A feature may add more than one module
(for example `network` and `arrivals`). Modules talk to each other through exported service functions,
never through HTTP.

**Web (`apps/web/src/`)**
| Path | Contents |
|---|---|
| `main.tsx`, `App.tsx` | Entry, router, providers |
| `config.ts` | The only place that reads `import.meta.env` (ADR-0005) |
| `pages/<Page>.tsx` | One file per route |
| `components/` | Shared UI (Badge, Button, TopBar, BottomSheet, …) |
| `features/<feature>/` | Feature-only components and hooks |
| `lib/api.ts`, `lib/ws.ts`, `lib/i18n.ts`, `lib/storage.ts` | Eden Treaty client, WebSocket client with GET fallback, i18next setup, localStorage helpers |
| `locales/lo.json`, `locales/en.json` | Translations, namespaced by feature (`arrivals.*`) |
| `styles/theme.css` | Tailwind theme tokens (`@theme`), the only place for colours, fonts and sizes |

**Shared (`packages/shared/src/`)**: pure TypeScript that both apps run, with no framework or DB imports.
Each file has its own `*.test.ts`.

## Alternatives considered
| Option | Pros | Cons |
|---|---|---|
| One file per module | Less ceremony | Routes, logic and schemas mix; hard to unit-test the service |
| Layered folders (`routes/`, `services/`) | Familiar | A feature spreads over many folders |

## Consequences
- Positive: an implementer knows where every file goes, and the service tests need no HTTP.
- Negative / follow-ups: the scaffold PR fills the matching `TODO(doe-init)` lines in AGENTS.md and
  `docs/project/architecture.md`.
