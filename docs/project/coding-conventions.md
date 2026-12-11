# Coding conventions

Follow the code around you. When modules differ, match the module you are changing.

## Code

- Lint: TODO(doe-init): linter. Format: TODO(doe-init): formatter (changed files only). A change adds no lint errors and no new warnings.
- TypeScript strict as configured per workspace; no `any` and no `@ts-ignore` in new code without a comment saying why.
- Web: place pages, components and API calls as described in [architecture](architecture.md). Logic in
  hooks and pure helpers, not in JSX.
- API: new endpoints go in the feature's plugin (route → service); schemas validate every input (TODO(doe-init): input validation approach (G2 decision));
  errors use TODO(doe-init): error classes + onError handler (G2 decision).
- Shared request/response types: Eden Treaty (`typeof app`) plus `packages/shared` (planned, from docs).
- Styling tokens from `TODO(doe-init): theme tokens file`. Text: every key in TODO(doe-init): translation files path for lo,en.
- Never hand-edit `dist/`, `dev-dist/` (vite-plugin-pwa), `docs/diagrams/*.html` (rendered by Archify from `docs/diagrams/src/`), the lockfile `bun.lock` (edited only by Bun).

## Tests

- Web: TODO(doe-init): web test tools. API: `bun test` (planned, from docs).
- New logic (services, guards, schemas, calculations, mappers, web helpers) gets unit tests.

## Git

See `AGENTS.md` → Git and `docs/README.md` → Branches.
