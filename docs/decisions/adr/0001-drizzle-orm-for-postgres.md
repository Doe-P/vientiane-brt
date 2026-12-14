# ADR-0001: Drizzle ORM on Bun.sql for PostgreSQL + PostGIS

- **Status:** Accepted
- **Date:** 2026-12-11
- **Deciders:** Doe-P, Claude Code (author)
- **Accepted in:** https://github.com/Doe-P/vientiane-brt/pull/2 (G2 approved 2026-12-11)
- **Related:** feature `arrivals` (G2), ARR-REQ-08, ARR-REQ-15, ARR-REQ-18; `docs/diagrams/06-database.erd.html`

## Context
- `docs/project/` says "PostgreSQL 16 + PostGIS; database access library not chosen (G2 decision)".
- The API runs on Bun (Elysia). The schema has PostGIS columns: `patterns.shape` is a LineString, and
  `stops.location` and `pings.location` are Points.
- Feature `ride` needs `ST_LineLocatePoint` (technical spec, step 1).
- The web gets its types from Eden Treaty, so typed rows in the API are enough. The web never sees the DB.
- Schema changes must go through migrations (AGENTS.md).

## Decision
- Use **Drizzle ORM** (`drizzle-orm`) with Bun's built-in Postgres client (`drizzle-orm/bun-sql`), so no
  separate driver package is needed.
- **drizzle-kit** is a dev dependency that generates SQL migrations from the schema and applies them.
- Paths:
  - Schema: `apps/api/src/db/schema.ts`.
  - Client: `apps/api/src/db/client.ts`. It reads the URL from the config module (ADR-0005).
  - Migrations: `apps/api/drizzle/` holds plain SQL files that are reviewed in the PR.
- PostGIS:
  - The first migration is a custom one (`drizzle-kit generate --custom`) that runs
    `CREATE EXTENSION IF NOT EXISTS postgis`.
  - Point columns use Drizzle's `geometry(..., { type: 'point', srid: 4326 })`.
  - LineString columns use a small `customType` in `apps/api/src/db/types.ts`.
  - Spatial functions (`ST_LineLocatePoint`, `ST_DWithin`, KNN `<->`) are written with Drizzle's `sql`
    template, which stays parameterised.
- Migrations run with `drizzle-kit migrate` against the local DB, and in production as a deploy step.
  Never against a shared DB from an agent (AGENTS.md).

## Alternatives considered
| Option | Pros | Cons |
|---|---|---|
| Bun.sql + hand-written SQL | No dependency | Untyped rows, a home-made migration runner |
| Kysely | Typed SQL builder | Separate migration tool and a type codegen step |
| Prisma | Popular, good tooling | PostGIS columns are `Unsupported`, heavier engine on Bun |

## Consequences
- Positive: one TypeScript schema gives typed queries and migrations. PostGIS stays in plain SQL where it
  matters. Nothing to install besides the two packages.
- Negative / follow-ups:
  - Adds `drizzle-orm` and `drizzle-kit`, installed in the scaffold task that the issue names (AGENTS.md:
    dependencies only when the issue says so).
  - The scaffold PR fills `TODO(doe-init)` for the schema file and the migrations folder in AGENTS.md and
    `docs/project/`.
  - Drizzle's `geometry` support for LineString is partial, so the custom type needs a unit test.
  - *Note (2026-12-14, #6):* `drizzle-kit migrate` refuses to run without a `pg`/`postgres` driver. Migrations are
    therefore applied with the `drizzle-orm/bun-sql` migrator (`bun run --filter '@vientiane-brt/api' db:migrate`,
    `apps/api/src/db/migrate.ts`), and drizzle-kit only generates them. `drizzle-kit generate` also drops the type and
    SRID of `geometry()` point columns, so `0001_network.sql` carries `geometry(Point,4326)` as a reviewed hand edit.
    The decision itself is unchanged.
