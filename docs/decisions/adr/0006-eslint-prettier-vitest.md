# ADR-0006: ESLint + Prettier for lint/format, Vitest for web tests

- **Status:** Accepted
- **Accepted in:** https://github.com/Doe-P/vientiane-brt/pull/3 (G3 approved 2026-12-11)
- **Date:** 2026-12-11
- **Deciders:** Doe-P, Claude Code (author)
- **Related:** ARR-T-01, ARR-T-02; AGENTS.md → Quality gates

## Context
- AGENTS.md leaves the linter, the formatter, the web test tools and the gate commands as `TODO(doe-init)`.
- The API and shared code already use `bun test` (`docs/project/tech-stack.md`).
- The developer chose ESLint + Prettier + Vitest on 2026-12-11 in chat.

## Decision
- **Lint:** ESLint 9 with flat config in `eslint.config.js` at the root. It uses `typescript-eslint`
  (recommended, type-aware for `apps/*` and `packages/*`), `eslint-plugin-react-hooks` and
  `eslint-plugin-react-refresh` for the web, and `eslint-config-prettier` last.
- **Format:** Prettier, configured in `.prettierrc` at the root. Lint does not check formatting: a separate
  `format:check` runs in CI.
- **Web tests:** Vitest with jsdom, `@testing-library/react` and `@testing-library/jest-dom`, configured in
  `apps/web/vitest.config.ts`. Test files are `*.test.ts(x)` next to the file.
- **API and shared tests:** `bun test`, unchanged.
- **Gate commands** (root `package.json`; ARR-T-01 fills them into AGENTS.md):
  - `bun run lint` → `eslint .`
  - `bun run typecheck` → `tsc -b` in each workspace
  - `bun run test` → `bun test` in apps/api and packages/shared, then `vitest run` in apps/web
  - `bun run build` → each workspace's build

## Alternatives considered
| Option | Pros | Cons |
|---|---|---|
| Biome | One fast tool, little config | Fewer React rules; less familiar to contributors |
| `bun test` for the web too | One runner | DOM testing support for React is weaker than Vitest + jsdom |

## Consequences
- Positive: a common and well-documented setup with React hooks rules.
- Negative / follow-ups:
  - More dev dependencies and config files, all added by ARR-T-01 and ARR-T-02 under their issues'
    permission.
  - Two test runners, which the test gate runs in sequence.
