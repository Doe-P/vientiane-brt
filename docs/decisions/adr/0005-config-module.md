# ADR-0005: Config modules (`apps/api/src/config.ts`, `apps/web/src/config.ts`)

- **Status:** Accepted
- **Date:** 2026-12-11
- **Deciders:** Doe-P, Claude Code (author)
- **Accepted in:** https://github.com/Doe-P/vientiane-brt/pull/2 (G2 approved 2026-12-11)
- **Related:** feature `arrivals` (G2); ADR-0004

## Context
- AGENTS.md: "Never read `Bun.env` / `process.env` / `import.meta.env` outside the config layer". The config
  module is a TODO ("G2 decision").
- The technical spec keeps every tuning value (ETA thresholds, distances) "in one settings file" so it can be
  adjusted after field tests.

## Decision
- **API: `apps/api/src/config.ts`**
  - Reads `Bun.env` once at start and checks it with a TypeBox schema (`Value.Check`).
  - Exits with a clear message that names the missing variable, never its value.
  - Exports a frozen `config` object with two parts:
    - `env`: `DATABASE_URL`, `ADMIN_PASSWORD_HASH`, `JWT_SECRET`, `R2_*`, `PORT`, `CORS_ORIGIN`.
      Feature `arrivals` uses only `DATABASE_URL`, `PORT` and `CORS_ORIGIN`. The others become required
      when their feature ships.
    - `tuning`: constants with their defaults from the technical spec (for example
      `liveMaxAgeS: 60`, `staleToScheduleS: 300`, `arrivalsPerDirection: 3`, `liveTickMs: 5000`,
      `patternArrivalsThrottleMs: 5000`, `wsMaxSubscriptions: 10`). They are code constants, not env vars.
- **Web: `apps/web/src/config.ts`**
  - Reads `import.meta.env.VITE_API_URL` and `VITE_WS_URL` and checks they are set.
  - Exports `config`, plus web constants such as `pollFallbackMs: 20000`.
- **Shared constants:** values both sides need go in `packages/shared/src/constants.ts`, for example
  `WALK_M_PER_MIN: 80`, `WALK_DETOUR_FACTOR: 1.3` (ARR-D-16), `SERVICE_TZ_OFFSET_MIN: 420`.
- Tests import `config` and override `tuning` through a test helper, never through env.

## Alternatives considered
| Option | Pros | Cons |
|---|---|---|
| A config library (e.g. `env-schema`, `t3-env`) | Ready-made | New dependency for ~10 lines of code |
| Read env where needed | Quick | Forbidden by AGENTS.md; values scattered |

## Consequences
- Positive: one place to find and change settings, and a bad deploy fails at start, not mid-request.
- Negative / follow-ups: the scaffold PR fills the config TODO in AGENTS.md and `docs/project/`. The
  `CORS_ORIGIN` variable is new: add it to the env list in CLAUDE.md and `docs/project/` in that PR.
