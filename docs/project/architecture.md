# Architecture

Describes the code as it is. Change this file only when a PR changes project-wide architecture.

## Workspaces and boundaries

- `apps/web` (React + Vite SPA) calls `apps/api` (Elysia on Bun) over HTTP and WebSocket. The web may
  import only the API's exported `App` type (Eden Treaty); neither imports the other's runtime code.
- Shared code: `packages/shared` (`@vientiane-brt/shared`) — types, constants, distance-along-route helpers (planned, from docs). Shared types: Eden Treaty (`typeof app`) plus `packages/shared`.
- Deploy: web on Cloudflare Pages; API + PostgreSQL/PostGIS on a VPS in Singapore (provider not chosen) with Docker Compose + Caddy; nightly backups to Cloudflare R2 (planned, from docs).

## Web

SPA, React Router.

| Folder | Contents |
|---|---|
| `main.tsx`, `App.tsx` | Entry, router, providers |
| `config.ts` | The only place that reads `import.meta.env` (ADR-0005) |
| `pages/` | One file per route (`apps/web/src/pages/`) |
| `components/` | Shared UI (created in ARR-T-10) |
| `features/<feature>/` | Feature-only components and hooks |
| `lib/` | `api.ts` (Eden Treaty client) and `i18n.ts`. `ws.ts` and `storage.ts` are later tasks |
| `locales/lo.json`, `locales/en.json` | Translations (`apps/web/src/locales/{lo,en}.json`) |
| `styles/theme.css` | Tailwind theme tokens (`apps/web/src/styles/theme.css`) |

- Data: TanStack Query; API client Eden Treaty; live updates WebSocket `/ws` (`stop:<id>`, `pattern:<id>`), falling back to GET every 20 s (planned, from docs).
- Styling: Tailwind CSS; tokens in `apps/web/src/styles/theme.css`; font Noto Sans Lao.
- Localization: react-i18next; messages in `apps/web/src/locales/{lo,en}.json`.
- PWA: vite-plugin-pwa (manifest only); offline cache of routes and stops (planned, from docs).
- Maps: MapLibre GL + OpenFreeMap tiles (planned, from docs).

## API

One Elysia plugin per feature in `apps/api/src/modules/<feature>/` (ADR-0004):

| File | Contents |
|---|---|
| `index.ts` | The Elysia plugin: routes only |
| `service.ts` | Logic and DB access |
| `schemas.ts` | `t` schemas (ADR-0002) |
| `*.test.ts` | Unit tests next to the file; `index.test.ts` holds route tests |

`apps/api/src/lib/` holds cross-module helpers such as `errors.ts`; `apps/api/src/index.ts` creates the app, registers the error handler and mounts every module.

Planned request path (from docs): HTTPS → Cloudflare → Caddy → Elysia app → handler → service → PostgreSQL/PostGIS; live state (vehicles, arrivals, rate limits) in process memory, no Redis. Diagrams: `docs/diagrams/01-system-overview.html`, `04-eta-pipeline.dataflow.html`.

- Prefix / versioning: `/api/v1`.
- Validation: Elysia `t` (TypeBox) schemas on every body, query and param (ADR-0002).
- Errors: classes in `apps/api/src/lib/errors.ts` plus one global `onError` handler (ADR-0003). Body: `{ "error": { "code", "message" } }`.
- Auth: passenger routes are public; `/admin` routes need a JWT from a single admin password (planned, from docs). Rate limits: in memory: pings 1 request / 10 s per ride session, reports 10 / hour per daily device hash (planned, from docs).
- WebSocket: WebSocket `/ws` pushes `arrivals` and `vehicles` (planned, from docs). Jobs: 03:00 refresh `segment_times` and delete data older than 30 days; 02:00 `pg_dump` to R2 (planned, from docs).
- Config: `apps/api/src/config.ts` is the only API module that reads `Bun.env`; it validates the environment at start and exposes `env` plus `tuning` (ADR-0005). The web config module is `apps/web/src/config.ts`; it is the only web file that reads `import.meta.env`.
- Data: PostgreSQL 16 + PostGIS (planned, from docs); database access library not chosen (G2 decision); schema `TODO(doe-init): schema file`, migrations `TODO(doe-init): migrations folder`.
