# AGENTS.md — Shared rules for all coding agents

## Project
TypeScript monorepo `vientiane-brt` (PWA that shows Vientiane BRT passengers where buses are and when they arrive, from the timetable plus locations shared by riders (no on-bus GPS), Web (mobile and desktop browsers), installable PWA (planned, from docs)). Bun 1.4.5 workspaces (pinned in `.bun-version` and `packageManager`).
- `apps/web` — React 19.3.1 + Vite 8.4.2 single-page web app (`@vientiane-brt/web`).
- `apps/api` — Elysia 1.4.32 API on Bun: REST + WebSocket (`@vientiane-brt/api`).
- Other workspaces: `packages/shared` (`@vientiane-brt/shared`) — types, constants, time, schedule slots, arrival merge and route helpers.
Languages: lo,en. Environments: local, production (env vars `DATABASE_URL`, `CORS_ORIGIN`, `ADMIN_PASSWORD_HASH`, `JWT_SECRET`, `R2_*` (API) and `VITE_API_URL`, `VITE_WS_URL` (web) (planned, from docs); no `.env*` files yet). Deploy: web on Cloudflare Pages; API + PostgreSQL/PostGIS on a VPS in Singapore (provider not chosen) with Docker Compose + Caddy; nightly backups to Cloudflare R2 (planned, from docs).
Status: scaffolded — Bun workspaces, the Elysia API skeleton (`GET /api/v1/health`), the web skeleton (router, theme, i18n, query client, Eden client; #5), the database schema and first migrations (#6), the shared helpers (#8), the web shared components (#13), the API network module (#9), the API alerts module (#11) and the four gates exist; the other feature tasks (#7, #10, #12, #14–#22) follow. Values still marked "(planned, from docs)" come from `docs/` and must be confirmed when the code exists.
Follow the existing code. Never invent new architecture, packages, or folder conventions.
Domain terms: `CONTEXT.md`. Details: `docs/project/` (start at `docs/README.md`).

## Architecture (as-is)
- Web: SPA, React Router. Folders under `apps/web/src` (ADR-0004): `main.tsx`, `App.tsx`, `config.ts`, `pages/`, `components/`, `features/<feature>/`, `lib/`, `locales/`, `styles/`. Pages in `apps/web/src/pages/`, shared UI in `apps/web/src/components/`.
- API: one Elysia plugin per feature in `apps/api/src/modules/<feature>/` (`index.ts` routes, `service.ts` logic, `schemas.ts`, `*.test.ts`; ADR-0004), mounted in
  `apps/api/src/index.ts`. Prefix `/api/v1`. The network is loaded into memory at start (`modules/network`). WebSocket: WebSocket `/ws` pushes `arrivals` and `vehicles` (planned, from docs). Jobs: 03:00 refresh `segment_times` and delete data older than 30 days; 02:00 `pg_dump` to R2 (planned, from docs).
- The web talks to the API over HTTP/WebSocket only. It may import the API's exported `App` **type** for
  Eden Treaty, never API runtime code; the API never imports from `apps/web`. Shared types: Eden Treaty (`typeof app`) plus `packages/shared`.

## Required patterns
- Web data: TanStack Query through the Eden Treaty client. Live updates: WebSocket `/ws` (`stop:<id>`, `pattern:<id>`), falling back to GET every 20 s (planned, from docs).
- API validation: Elysia `t` (TypeBox) schemas (ADR-0002). Every body, query and param declares a schema on the route.
- API errors: error classes and the global `onError` handler in `apps/api/src/lib/errors.ts`, body `{ "error": { "code", "message" } }` (ADR-0003). Never return stack traces or internal messages.
- Auth: passenger routes are public; `/admin` routes need a JWT from a single admin password (planned, from docs). A new route states whether it is public. Rate limits: in memory: pings 1 request / 10 s per ride session, reports 10 / hour per daily device hash (planned, from docs).
- Config: `apps/api/src/config.ts` (API) and `apps/web/src/config.ts` (web, #5) are the config modules (ADR-0005). Never read `Bun.env` / `process.env` / `import.meta.env` outside the config layer;
  never hard-code secrets or URLs.
- Database: PostgreSQL 16 + PostGIS; Drizzle ORM on Bun.sql (ADR-0001). Schema in `apps/api/src/db/schema.ts` (mirrors the ERD `docs/diagrams/06-database.erd.html`), migrations in `apps/api/drizzle/`; schema changes only with a migration and only when the issue says so.
- Styling: Tailwind CSS; tokens from `apps/web/src/styles/theme.css`. No hard-coded colours or font sizes outside it.
- i18n: every user-facing string in `apps/web/src/locales/{lo,en}.json` for ALL of lo,en. No hard-coded UI strings.
- Never edit generated output by hand: `dist/`, `dev-dist/` (vite-plugin-pwa), `docs/diagrams/*.html` (rendered by Archify from `docs/diagrams/src/`), the lockfile `bun.lock` (edited only by Bun).
- Reuse before writing: check `apps/web/src/components/`, shared workspaces and existing API modules.

## Tests
- Web: Vitest + Testing Library. API: `bun test`; tests next to the file (`*.test.ts`).
- New or changed service logic, guards, schemas, calculations and mappers need unit tests.
  A new endpoint needs a route test (`app.handle(new Request(...))`) for success and each documented error.
- A bug fix ships with a test that fails before the fix.

## Quality gates (must pass before a task is "done")
Baseline: `feature/impl-arrivals` after #9 and #11 (lint 0 errors / 0 warnings, typecheck 0; test counts per workspace below).
1. `bun run lint` — 0 errors and no NEW warnings vs baseline (baseline: 0 errors, 0 warnings).
2. `bun run typecheck` — 0 errors (baseline: 0).
3. `bun run test` — 0 failures (baseline: api 102 pass / 27 skip / 0 fail without a database, 121 pass / 0 fail with one (#6, #7, #9, #11); web 41 pass / 0 fail; shared 39 pass / 0 fail). Judge from the runner's summary per workspace (`N pass` / `N fail`), not the last log line.
4. `bun run build` — every workspace builds (baseline: api and web build; shared has no build script).

## Commands
- `bun install --frozen-lockfile` (root only; never inside a workspace; never a plain install that rewrites the lockfile)
- Run: `docker compose up -d db` for the local database, then e.g.
  `DATABASE_URL=postgres://brt:brt@localhost:5432/brt CORS_ORIGIN=http://localhost:5173 bun run dev` (API, watch mode).
  Web: `VITE_API_URL=http://localhost:3000 VITE_WS_URL=ws://localhost:3000/ws bun run dev:web`.
  There are no `.env*` files: pass env vars in the shell.
- Migrate: `DATABASE_URL=postgres://brt:brt@localhost:5432/brt bun run --filter '@vientiane-brt/api' db:migrate`
- Import data: `DATABASE_URL=postgres://brt:brt@localhost:5432/brt bun run --filter '@vientiane-brt/api' import:gtfs apps/api/fixtures/gtfs-line1` (the placeholder Line 1; replaces the network tables in one transaction, so restart the API afterwards)

## Forbidden
- Reading, printing, editing or committing: `.env*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `.npmrc`, `bunfig.toml`, `serviceAccount*.json`, `*-credentials.json`, `credentials.json`, `.dev.vars`, `.wrangler/` (none exist yet), and any `.env*` file.
- Adding, removing or upgrading dependencies (any `package.json` dependency field or the lockfile),
  changing `tsconfig*`, lint/format config, `vite.config.*`, `bunfig.toml`, Docker, Caddy or CI files,
  or database schema/migrations, unless the issue explicitly says so.
- Touching files outside the issue's scope; drive-by refactors or formatting of unrelated code.
- `git add -A`, `git add .`, `git commit -a` — stage explicit paths only.
- Amending, rebasing, force-pushing, merging PRs, pushing to `main` or to an existing
  feature branch, creating releases, deploying, running migrations against a shared database.

## Git
- Feature work uses a feature branch `feature/impl-<feature-slug>`, created from `main`:
  - Docs: `docs/<feature-slug>` from the feature branch; the docs PR targets the feature branch.
  - Issues: `feature/`, `bugfix/`, `refactor/`, `chore/` + `<issue#>-<slug>` from the feature branch;
    the PR targets the feature branch.
  - Only the feature branch is merged into `main`, after all its issues are done.
    Sync `main` into the feature branch with a merge PR, never a rebase.
- Work outside a feature: branch from `main` as `<prefix>/<issue#>-<slug>`; the PR targets `main`.
- Commits: Conventional Commits `type(scope): subject (#issue)` (feat, fix, refactor, perf, chore, test, docs).
  Scope is the workspace or module, e.g. `feat(api/rides): …`, `fix(web): …`.
- PR body: `## Summary`, `## Test plan` (checkboxes), `## Traceability`, `Closes #<issue>`.
