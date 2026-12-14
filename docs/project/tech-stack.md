# Tech stack

Versions are pinned in each `package.json` and the lockfile; this list says what each choice is for.

| Concern | Choice |
|---|---|
| Runtime | Bun 1.4.5 (pinned in `.bun-version` and `packageManager`) workspaces, TypeScript 6.0.3 |
| Web framework | React TODO(doe-init): React version + Vite TODO(doe-init): Vite version (SPA, React Router (planned, from docs)) |
| API framework | Elysia 1.4.32 |
| API types to web | Eden Treaty (`typeof app`) plus `packages/shared` (planned, from docs) |
| Data fetching (web) | TanStack Query (planned, from docs) |
| Realtime | WebSocket `/ws` pushes `arrivals` and `vehicles` (planned, from docs) · web: WebSocket `/ws` (`stop:<id>`, `pattern:<id>`), falling back to GET every 20 s (planned, from docs) |
| Styling | Tailwind CSS (planned, from docs) |
| Maps | MapLibre GL + OpenFreeMap tiles (planned, from docs) |
| Localization | react-i18next (planned, from docs) (lo,en) |
| PWA | vite-plugin-pwa, offline cache of routes and stops (planned, from docs) |
| Validation (API) | Elysia `t` (TypeBox) schemas on every body, query and param (ADR-0002) |
| Database / ORM | PostgreSQL 16 + PostGIS (planned, from docs); database access library not chosen (G2 decision) |
| Auth | passenger routes are public; `/admin` routes need a JWT from a single admin password (planned, from docs) |
| Jobs | 03:00 refresh `segment_times` and delete data older than 30 days; 02:00 `pg_dump` to R2 (planned, from docs) |
| Lint / format | ESLint 9 (flat config) · Prettier 3 |
| Tests | Web: Vitest + Testing Library (set up in #5) · API: `bun test` |
| Deploy | web on Cloudflare Pages; API + PostgreSQL/PostGIS on a VPS in Singapore (provider not chosen) with Docker Compose + Caddy; nightly backups to Cloudflare R2 (planned, from docs) |
| UI design | FigCraft |
| Diagrams | Archify (sources in `docs/diagrams/src/`) |

CI/CD: GitHub Actions runs lint, format check, typecheck, test and build on every push and pull request
(`.github/workflows/ci.yml`).
