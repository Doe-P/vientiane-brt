# ADR-0003: Error response body `{ error: { code, message } }` and one onError handler

- **Status:** Accepted
- **Date:** 2026-12-11
- **Deciders:** Doe-P, Claude Code (author)
- **Accepted in:** https://github.com/Doe-P/vientiane-brt/pull/2 (G2 approved 2026-12-11)
- **Related:** ARR-Q-07 (answered 2026-12-11, chat), ARR-REQ-11; ADR-0002

## Context
- AGENTS.md leaves the error classes, the onError handler and the error body as TODO ("G2 decision").
- AGENTS.md also says: "Never return stack traces or internal messages".
- The api-spec of `arrivals` proposed `{ "error": { "code", "message" } }`.
- The web shows its own translated text for each code (lo, en), so `message` is never shown to users.

## Decision
- Body for every non-2xx HTTP response:
  ```json
  { "error": { "code": "NOT_FOUND", "message": "Stop not found" } }
  ```
  `code` is a stable UPPER_SNAKE string listed in each feature's api-spec.md. `message` is short English,
  for logs and debugging only.
- Error classes are in `apps/api/src/lib/errors.ts`:
  - `AppError(status, code, message)`, the base class.
  - `NotFoundError` (404 `NOT_FOUND`).
  - `ValidationError` (400 `VALIDATION_FAILED`).
  - `RateLimitedError` (429 `RATE_LIMITED`).
  - `UnauthorizedError` (401 `UNAUTHENTICATED`).
  - New codes are added there, never inline.
- One `onError` handler, registered once in `apps/api/src/index.ts`:
  - an `AppError` keeps its status and code;
  - an Elysia `VALIDATION` error becomes 400 `VALIDATION_FAILED`;
  - `NOT_FOUND` (an unknown route) becomes 404 `NOT_FOUND`;
  - anything else is logged with its stack and returns 500 `INTERNAL` with the message
    "Internal error".
- WebSocket errors use the same codes in `{ "type": "error", "code", "topic" }` (api-spec.md).
- On the web, the Eden Treaty client reads `error.value.error.code`, and each code maps to a message key.

## Alternatives considered
| Option | Pros | Cons |
|---|---|---|
| Flat `{ code, message }` | Shorter | Mixes with success bodies; harder to tell apart in generic client code |
| RFC 9457 Problem Details | Standard | More fields than needed; `type` URIs to maintain |

## Consequences
- Positive: one shape for every feature, and no internal details leak.
- Negative / follow-ups:
  - Every route test checks the body shape for each documented error.
  - The scaffold PR fills the error TODOs in AGENTS.md and `docs/project/`.
  - The arrivals api-spec drops "proposed" from its error line.
