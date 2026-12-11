# AGENTS.md — Shared rules for all coding agents

## Project
TypeScript monorepo `vientiane-brt` (PWA that shows Vientiane BRT passengers where buses are and when they arrive, from the timetable plus locations shared by riders (no on-bus GPS), Web (mobile and desktop browsers), installable PWA (planned, from docs)). Bun (planned, from docs) workspaces, Bun TODO(doe-init): pin Bun version (.bun-version / packageManager).
- `apps/web` — React TODO(doe-init): React version + Vite TODO(doe-init): Vite version single-page web app (`TODO(doe-init): web package name`).
- `apps/api` — Elysia TODO(doe-init): Elysia version API on Bun: REST + WebSocket (`TODO(doe-init): api package name`).
- Other workspaces: `packages/shared` — types, constants, distance-along-route helpers (planned, from docs).
Languages: lo,en. Environments: local, production (env vars `DATABASE_URL`, `ADMIN_PASSWORD_HASH`, `JWT_SECRET`, `R2_*` (API) and `VITE_API_URL`, `VITE_WS_URL` (web) (planned, from docs); no `.env*` files yet). Deploy: web on Cloudflare Pages; API + PostgreSQL/PostGIS on a VPS in Singapore (provider not chosen) with Docker Compose + Caddy; nightly backups to Cloudflare R2 (planned, from docs).
Status: docs only, no application code yet; values marked "(planned, from docs)" come from `docs/` and must be confirmed when the code exists.
Follow the existing code. Never invent new architecture, packages, or folder conventions.
Domain terms: `CONTEXT.md`. Details: `docs/project/` (start at `docs/README.md`).

## Architecture (as-is)
- Web: SPA, React Router (planned, from docs). TODO(doe-init): folders under apps/web/src after scaffold. Pages in `TODO(doe-init): pages folder`, shared UI in `TODO(doe-init): shared components folder`.
- API: one Elysia plugin per feature in `TODO(doe-init): API feature module root<feature>/` (TODO(doe-init): files per API module (G2 decision)), mounted in
  `apps/api/src/index.ts`. Prefix `/api/v1` (planned, from docs). WebSocket: WebSocket `/ws` pushes `arrivals` and `vehicles` (planned, from docs). Jobs: 03:00 refresh `segment_times` and delete data older than 30 days; 02:00 `pg_dump` to R2 (planned, from docs).
- The web talks to the API over HTTP/WebSocket only. It may import the API's exported `App` **type** for
  Eden Treaty, never API runtime code; the API never imports from `apps/web`. Shared types: Eden Treaty (`typeof app`) plus `packages/shared` (planned, from docs).

## Required patterns
- Web data: TanStack Query (planned, from docs) through Eden Treaty client (planned, from docs). Live updates: WebSocket `/ws` (`stop:<id>`, `pattern:<id>`), falling back to GET every 20 s (planned, from docs).
- API validation: TODO(doe-init): input validation approach (G2 decision). Every body, query and param declares a schema on the route.
- API errors: TODO(doe-init): error classes + onError handler (G2 decision); error body TODO(doe-init): error response body shape (G2 decision). Never return stack traces or internal messages.
- Auth: passenger routes are public; `/admin` routes need a JWT from a single admin password (planned, from docs). A new route states whether it is public. Rate limits: in memory: pings 1 request / 10 s per ride session, reports 10 / hour per daily device hash (planned, from docs).
- Config: TODO(doe-init): config module (G2 decision). Never read `Bun.env` / `process.env` / `import.meta.env` outside the config layer;
  never hard-code secrets or URLs.
- Database: PostgreSQL 16 + PostGIS (planned, from docs); database access library not chosen (G2 decision). Schema in the ERD `docs/diagrams/06-database.erd.html`; schema changes only with a migration and only when the issue says so (TODO(doe-init): migrations folder).
- Styling: Tailwind CSS (planned, from docs); tokens from `TODO(doe-init): theme tokens file`. No hard-coded colours or font sizes outside it.
- i18n: every user-facing string in TODO(doe-init): translation files path for ALL of lo,en. No hard-coded UI strings.
- Never edit generated output by hand: `dist/`, `dev-dist/` (vite-plugin-pwa), `docs/diagrams/*.html` (rendered by Archify from `docs/diagrams/src/`), the lockfile `bun.lock` (edited only by Bun).
- Reuse before writing: check `TODO(doe-init): shared components folder`, shared workspaces and existing API modules.

## Tests
- Web: TODO(doe-init): web test tools. API: `bun test` (planned, from docs); tests next to the file (`*.test.ts`).
- New or changed service logic, guards, schemas, calculations and mappers need unit tests.
  A new endpoint needs a route test (`app.handle(new Request(...))`) for success and each documented error.
- A bug fix ships with a test that fails before the fix.

## Quality gates (must pass before a task is "done")
Baseline at TODO(doe-init): no commits yet.
1. `TODO(doe-init): lint command` — 0 errors and no NEW warnings vs baseline (TODO(doe-init): baseline after scaffold).
2. `TODO(doe-init): typecheck command` — 0 errors (TODO(doe-init): baseline after scaffold).
3. `TODO(doe-init): test command` — 0 failures (baseline TODO(doe-init): baseline after scaffold). Judge from the runner's summary per workspace (`N pass` / `N fail`), not the last log line.
4. `TODO(doe-init): build command` — every workspace builds (TODO(doe-init): baseline after scaffold).

## Commands
- `bun install --frozen-lockfile` (root only; never inside a workspace; never a plain install that rewrites the lockfile)
- Run: TODO(doe-init): dev command; no scripts yet (scaffold is Day 1 of the spec)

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
