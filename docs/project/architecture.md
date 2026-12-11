# Architecture

Describes the code as it is. Change this file only when a PR changes project-wide architecture.

## Workspaces and boundaries

- `apps/web` (React + Vite SPA) calls `apps/api` (Elysia on Bun) over HTTP and WebSocket. The web may
  import only the API's exported `App` type (Eden Treaty); neither imports the other's runtime code.
- Shared code: `packages/shared` — types, constants, distance-along-route helpers (planned, from docs). Shared types: Eden Treaty (`typeof app`) plus `packages/shared` (planned, from docs).
- Deploy: web on Cloudflare Pages; API + PostgreSQL/PostGIS on a VPS in Singapore (provider not chosen) with Docker Compose + Caddy; nightly backups to Cloudflare R2 (planned, from docs).

## Web

SPA, React Router (planned, from docs).

| Folder | Contents |
|---|---|
| TODO(doe-init): folders after scaffold | |

- Data: TanStack Query (planned, from docs); API client Eden Treaty client (planned, from docs); live updates WebSocket `/ws` (`stop:<id>`, `pattern:<id>`), falling back to GET every 20 s (planned, from docs).
- Styling: Tailwind CSS (planned, from docs); tokens in `TODO(doe-init): theme tokens file`; font TODO(doe-init): app font.
- Localization: react-i18next (planned, from docs); messages in TODO(doe-init): translation files path.
- PWA: vite-plugin-pwa, offline cache of routes and stops (planned, from docs).
- Maps: MapLibre GL + OpenFreeMap tiles (planned, from docs).

## API

One Elysia plugin per feature in `TODO(doe-init): API feature module root<feature>/`: TODO(doe-init): files per API module (G2 decision).

Planned request path (from docs): HTTPS → Cloudflare → Caddy → Elysia app → handler → service → PostgreSQL/PostGIS; live state (vehicles, arrivals, rate limits) in process memory, no Redis. Diagrams: `docs/diagrams/01-system-overview.html`, `04-eta-pipeline.dataflow.html`.

- Prefix / versioning: `/api/v1` (planned, from docs).
- Validation: TODO(doe-init): input validation approach (G2 decision).
- Errors: TODO(doe-init): error classes + onError handler (G2 decision). Body: TODO(doe-init): error response body shape (G2 decision).
- Auth: passenger routes are public; `/admin` routes need a JWT from a single admin password (planned, from docs). Rate limits: in memory: pings 1 request / 10 s per ride session, reports 10 / hour per daily device hash (planned, from docs).
- WebSocket: WebSocket `/ws` pushes `arrivals` and `vehicles` (planned, from docs). Jobs: 03:00 refresh `segment_times` and delete data older than 30 days; 02:00 `pg_dump` to R2 (planned, from docs).
- Config: TODO(doe-init): config module (G2 decision).
- Data: PostgreSQL 16 + PostGIS (planned, from docs); database access library not chosen (G2 decision); schema `TODO(doe-init): schema file`, migrations `TODO(doe-init): migrations folder`.
