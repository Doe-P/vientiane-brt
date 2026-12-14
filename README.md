# Vientiane BRT Tracker

A web app (installable PWA) that shows Vientiane BRT passengers where buses are and when they will arrive
at their stop. The buses have no public GPS feed, so the app combines the timetable with locations shared
by riders who open the app on the bus. Lao (default) and English.

**Status:** scaffolded. The Bun workspaces monorepo and the Elysia API skeleton exist (`GET /api/v1/health`),
and the lint, format, typecheck, test and build gates pass. The web app comes next (#5); the MVP is planned
as a two-week build.

## Documents

| Document | Contents |
|---|---|
| [Scope (Thai)](<docs/ขอบเขตงาน แพลตฟอร์มติดตามรถ BRT เวียงจันทน์.md>) | Goals, scope, data sources, UX principles, risks, success metrics |
| [Technical spec (Thai)](<docs/สเปกเทคนิค ติดตามรถ BRT เวียงจันทน์ (MVP 2 สัปดาห์).md>) | MVP scope, project layout, database, API, ETA algorithm, screens, day-by-day plan |
| [Diagrams](docs/diagrams/) | System overview, arrivals and ride-mode sequences, ETA pipeline, vehicle freshness, database ERD (open the HTML files in a browser; sources in `docs/diagrams/src/`) |
| [Project reference](docs/project/overview.md) | Architecture, tech stack, conventions, development setup |
| [Glossary](CONTEXT.md) | Domain terms |
| [Agent rules](AGENTS.md) | Rules for AI coding agents working in this repo |

## Planned stack

React + Vite (PWA) on Cloudflare Pages · Elysia on Bun · PostgreSQL + PostGIS on a VPS (Docker Compose +
Caddy) · MapLibre + OpenFreeMap · GTFS / GTFS-Realtime feeds.

## Build and run

Prerequisites: Bun 1.4.5 (see `.bun-version`) and Docker (for the local database).

```sh
bun install --frozen-lockfile
docker compose up -d db          # PostgreSQL 16 + PostGIS on localhost:5432
```

The API reads these environment variables:

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `DATABASE_URL` | yes | — | PostgreSQL connection string; validated at start |
| `PORT` | no | `3000` | HTTP port of the API |
| `CORS_ORIGIN` | yes | — | The one browser origin allowed by CORS, e.g. `http://localhost:5173` |
| `NODE_ENV` | no | `development` | `development`, `test` or `production` |

There are no `.env*` files: pass the variables in the shell.

```sh
DATABASE_URL=postgres://brt:brt@localhost:5432/brt CORS_ORIGIN=http://localhost:5173 bun run dev
```

Quality gates, run from the repository root:

```sh
bun run lint
bun run format:check
bun run typecheck
bun run test
bun run build
```

## License

[Apache License 2.0](LICENSE).
