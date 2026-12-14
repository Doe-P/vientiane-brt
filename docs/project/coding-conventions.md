# Coding conventions

Follow the code around you. When modules differ, match the module you are changing.

## Code

- Lint: ESLint 9 flat config (`eslint.config.js`). Format: Prettier (`.prettierrc`; changed files only, and `bun run format:check` in CI). A change adds no lint errors and no new warnings.
- TypeScript strict as configured per workspace; no `any` and no `@ts-ignore` in new code without a comment saying why.
- Web: place pages, components and API calls as described in [architecture](architecture.md). Logic in
  hooks and pure helpers, not in JSX.
- API: new endpoints go in the feature's plugin (route → service); schemas validate every input (Elysia `t`, ADR-0002);
  errors use the classes and the global `onError` handler in `apps/api/src/lib/errors.ts` (ADR-0003).
- Shared request/response types: Eden Treaty (`typeof app`) plus `packages/shared` — types, constants, time, schedule slots, arrival merge and route helpers.
- Styling tokens from `apps/web/src/styles/theme.css`. Text: every key in `apps/web/src/locales/{lo,en}.json` for lo,en.
- Never hand-edit `dist/`, `dev-dist/` (vite-plugin-pwa), `docs/diagrams/*.html` (rendered by Archify from `docs/diagrams/src/`), the lockfile `bun.lock` (edited only by Bun).

## Tests

- Web: Vitest + Testing Library. API: `bun test`.
- New logic (services, guards, schemas, calculations, mappers, web helpers) gets unit tests.

## Git

See `AGENTS.md` → Git and `docs/README.md` → Branches.
