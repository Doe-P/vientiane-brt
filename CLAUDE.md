# CLAUDE.md

@AGENTS.md

## Context
- Product: PWA that shows Vientiane BRT passengers where buses are and when they arrive, from the timetable plus locations shared by riders (no on-bus GPS). Languages: Lao (default), English. Glossary: `CONTEXT.md`.
- Environments: local, production (`apps/web/src/main.tsx` (planned, from docs), `apps/api/src/index.ts`, env vars `DATABASE_URL`, `CORS_ORIGIN`, `ADMIN_PASSWORD_HASH`, `JWT_SECRET`, `R2_*` (API) and `VITE_API_URL`, `VITE_WS_URL` (web) (planned, from docs); no `.env*` files yet).
- Docs index: `docs/README.md`. Project reference: `docs/project/`.
  Feature docs, handoffs and test results: `docs/implementation/<feature_slug>/`.
  Templates: `docs/implementation/_templates/`. ADRs: `docs/decisions/adr/`.

## Working on a task
- If you were given a handoff file, it defines your scope. Do only that.
- Write your completion report in the section the handoff specifies.
