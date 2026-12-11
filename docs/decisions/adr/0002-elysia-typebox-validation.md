# ADR-0002: Validate API input with Elysia `t` (TypeBox)

- **Status:** Accepted
- **Date:** 2026-12-11
- **Deciders:** Doe-P, Claude Code (author)
- **Accepted in:** https://github.com/Doe-P/vientiane-brt/pull/2 (G2 approved 2026-12-11)
- **Related:** feature `arrivals` (G2), ARR-REQ-07/AC-3, ARR-REQ-11/AC-2; ADR-0003

## Context
- AGENTS.md: "Every body, query and param declares a schema on the route". The approach is a TODO
  ("G2 decision").
- The web reads the API types through Eden Treaty (`typeof app`).

## Decision
- Every route declares `params`, `query`, `body` (and `response` for 200) with Elysia's built-in `t`
  (TypeBox).
- Schemas live in the module's `schemas.ts` (ADR-0004) and are registered as models where they are reused.
- Shared schema pieces used by several modules go in `apps/api/src/lib/schemas.ts`. For example the
  `Arrival` object and the id string `t.String({ minLength: 1, maxLength: 64 })`.
- Validation failures become `400 VALIDATION_FAILED` in the error shape from ADR-0003. The TypeBox details go
  to the log, not the response.
- WebSocket messages are validated with the same `t` schemas (Elysia `ws({ body })`).

## Alternatives considered
| Option | Pros | Cons |
|---|---|---|
| Zod (via Standard Schema) | Familiar | Extra dependency, a second schema style, slower type inference for Eden |
| Manual checks | No library | Easy to miss a field; no types for Eden |

## Consequences
- Positive: no new dependency. The request and response types reach the web for free and stay in step with
  the runtime checks.
- Negative / follow-ups: TypeBox error messages are technical, so the onError handler (ADR-0003) must map
  them. The scaffold PR fills the validation TODO in AGENTS.md and `docs/project/`.
