# Development setup

Prerequisites and build commands are in [README.md](../../README.md). This page lists what the
AI workflow needs on top of that.

Bun TODO(doe-init): pin Bun version (.bun-version / packageManager), Bun (planned, from docs) workspaces.

## Run

```sh
bun install --frozen-lockfile
TODO(doe-init): dev command; no scripts yet (scaffold is Day 1 of the spec)
```

Environment files (env vars `DATABASE_URL`, `ADMIN_PASSWORD_HASH`, `JWT_SECRET`, `R2_*` (API) and `VITE_API_URL`, `VITE_WS_URL` (web) (planned, from docs); no `.env*` files yet) and secret files (`.env*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `.npmrc`, `bunfig.toml`, `serviceAccount*.json`, `*-credentials.json`, `credentials.json`, `.dev.vars`, `.wrangler/` (none exist yet)) are not in git; get them from the team.

## Checks before a PR

```sh
TODO(doe-init): lint command        # 0 errors, no new warnings vs main
TODO(doe-init): typecheck command   # 0 errors
TODO(doe-init): test command        # all tests pass
TODO(doe-init): build command       # every workspace builds
```
