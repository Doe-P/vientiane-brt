# Project overview

Vientiane BRT Tracker (`vientiane-brt`), a TypeScript monorepo on Bun: React + Vite web app in `apps/web`
and Elysia API in `apps/api`, for Web (mobile and desktop browsers), installable PWA (planned, from docs).
PWA that shows Vientiane BRT passengers where buses are and when they arrive, from the timetable plus locations shared by riders (no on-bus GPS). UI languages: Lao (default), English.

- Domain terms: [CONTEXT.md](../../CONTEXT.md)
- Build and run: [README.md](../../README.md), [development setup](development-setup.md)

## Features

| Area | Web pages (`apps/web`) | API modules (`apps/api/src/modules/`) |
|---|---|---|
| Not built yet | — | — |
| Arrivals at a stop (planned) | home, stop page | stops, arrivals |
| Route diagram + map (planned) | route page | routes, patterns, vehicles |
| Ride mode + reports (planned) | ride page | rides, pings, reports |
| Admin (planned) | /admin login, alerts, GTFS upload | admin, alerts, gtfs |

## Workspaces

| Workspace | Package | Purpose |
|---|---|---|
| `apps/web` | `TODO(doe-init): web package name` | Web app |
| `apps/api` | `@vientiane-brt/api` | REST + WebSocket API |
| `packages/shared` | `@vientiane-brt/shared` | Shared types, constants, route-distance helpers |

## Environments

local, production (entry points `apps/web/src/main.tsx`, `apps/api/src/index.ts`, settings in env vars `DATABASE_URL`, `CORS_ORIGIN`, `ADMIN_PASSWORD_HASH`, `JWT_SECRET`, `R2_*` (API) and `VITE_API_URL`, `VITE_WS_URL` (web) (planned, from docs); no `.env*` files yet). Deploy: web on Cloudflare Pages; API + PostgreSQL/PostGIS on a VPS in Singapore (provider not chosen) with Docker Compose + Caddy; nightly backups to Cloudflare R2 (planned, from docs).

Product scope and technical spec (Thai): `docs/ขอบเขตงาน แพลตฟอร์มติดตามรถ BRT เวียงจันทน์.md`, `docs/สเปกเทคนิค ติดตามรถ BRT เวียงจันทน์ (MVP 2 สัปดาห์).md`. Diagrams: `docs/diagrams/`.
