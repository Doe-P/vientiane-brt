# Vientiane BRT Tracker

A web app (installable PWA) that shows Vientiane BRT passengers where buses are and when they will arrive
at their stop. The buses have no public GPS feed, so the app combines the timetable with locations shared
by riders who open the app on the bus. Lao (default) and English.

**Status:** planning. There is no application code yet; the MVP is planned as a two-week build.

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

Not available yet. Commands will be added when the monorepo is scaffolded (see the technical spec, day 1).

## License

[Apache License 2.0](LICENSE).
