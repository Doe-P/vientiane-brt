# Development setup

Prerequisites and build commands are in [README.md](../../README.md). This page lists what the
AI workflow needs on top of that.

Bun 1.4.5 (pinned in `.bun-version` and `packageManager`), Bun workspaces.

## Run

```sh
bun install --frozen-lockfile
docker compose up -d db   # PostgreSQL 16 + PostGIS for local development
DATABASE_URL=postgres://brt:brt@localhost:5432/brt CORS_ORIGIN=http://localhost:5173 bun run dev
VITE_API_URL=http://localhost:3000 VITE_WS_URL=ws://localhost:3000/ws bun run dev:web
```

Environment files (env vars `DATABASE_URL`, `CORS_ORIGIN`, `ADMIN_PASSWORD_HASH`, `JWT_SECRET`, `R2_*` (API) and `VITE_API_URL`, `VITE_WS_URL` (web) (planned, from docs); no `.env*` files yet) and secret files (`.env*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `.npmrc`, `bunfig.toml`, `serviceAccount*.json`, `*-credentials.json`, `credentials.json`, `.dev.vars`, `.wrangler/` (none exist yet)) are not in git; get them from the team.

## Load the placeholder network

After migrating, import the placeholder Line 1 from `apps/api/fixtures/gtfs-line1` (ARR-Q-01):

```sh
DATABASE_URL=postgres://brt:brt@localhost:5432/brt bun run --filter '@vientiane-brt/api' import:gtfs apps/api/fixtures/gtfs-line1
```

The command replaces the network tables in one transaction and prints one line of counts per table. Restart
the API afterwards so the in-memory network reloads. The data is a placeholder: stop coordinates and Lao
names are invented (see the fixture's `README.md`).

## Checks before a PR

```sh
bun run lint          # 0 errors, no new warnings vs main
bun run format:check  # Prettier check
bun run typecheck     # 0 errors
bun run test          # all tests pass
bun run build         # every workspace builds
```
