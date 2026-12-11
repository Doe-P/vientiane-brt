# Tech stack

Versions are pinned in each `package.json` and the lockfile; this list says what each choice is for.

| Concern | Choice |
|---|---|
| Runtime | Bun TODO(doe-init): pin Bun version (.bun-version / packageManager), Bun (planned, from docs) workspaces, TypeScript TODO(doe-init): TypeScript version |
| Web framework | React TODO(doe-init): React version + Vite TODO(doe-init): Vite version (SPA, React Router (planned, from docs)) |
| API framework | Elysia TODO(doe-init): Elysia version |
| API types to web | Eden Treaty (`typeof app`) plus `packages/shared` (planned, from docs) |
| Data fetching (web) | TanStack Query (planned, from docs) |
| Realtime | WebSocket `/ws` pushes `arrivals` and `vehicles` (planned, from docs) · web: WebSocket `/ws` (`stop:<id>`, `pattern:<id>`), falling back to GET every 20 s (planned, from docs) |
| Styling | Tailwind CSS (planned, from docs) |
| Maps | MapLibre GL + OpenFreeMap tiles (planned, from docs) |
| Localization | react-i18next (planned, from docs) (lo,en) |
| PWA | vite-plugin-pwa, offline cache of routes and stops (planned, from docs) |
| Validation (API) | TODO(doe-init): input validation approach (G2 decision) |
| Database / ORM | PostgreSQL 16 + PostGIS (planned, from docs); database access library not chosen (G2 decision) |
| Auth | passenger routes are public; `/admin` routes need a JWT from a single admin password (planned, from docs) |
| Jobs | 03:00 refresh `segment_times` and delete data older than 30 days; 02:00 `pg_dump` to R2 (planned, from docs) |
| Lint / format | TODO(doe-init): linter · TODO(doe-init): formatter |
| Tests | Web: TODO(doe-init): web test tools · API: `bun test` (planned, from docs) |
| Deploy | web on Cloudflare Pages; API + PostgreSQL/PostGIS on a VPS in Singapore (provider not chosen) with Docker Compose + Caddy; nightly backups to Cloudflare R2 (planned, from docs) |
| UI design | FigCraft |
| Diagrams | Archify (sources in `docs/diagrams/src/`) |

CI/CD: GitHub Actions runs lint, tests and build on every push (planned, from docs); no workflow files yet
