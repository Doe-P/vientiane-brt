> Keep the section that matches this PR (Issue PR or Feature PR) and delete the other.

## Summary
-

## Issue PR (into `feature/impl-<feature>`)

### Test plan
- [ ] `TODO(doe-init): lint command` — 0 errors, no new warnings vs baseline
- [ ] `TODO(doe-init): typecheck command` — 0 errors
- [ ] `TODO(doe-init): test command` — 0 failures
- [ ] `TODO(doe-init): build command` — every workspace builds
- [ ] Translations added for all locales (lo,en) in TODO(doe-init): translation files path
- [ ] API changes match `api-spec.md` (routes, request/response fields, error codes); migration included if the schema changed
- [ ] Code review (`/doe-review`) APPROVED — round <N>, summary posted as a PR comment
- [ ]

### Traceability
- Closes #
- Implements: <KEY>-T-NN
- Covers: <KEY>-REQ-NN/AC-N
- Handoff: `docs/implementation/<feature>/handoffs/<issue#>-<KEY>-T-NN.md` (local)
- Code review: `docs/implementation/<feature>/reviews/<issue#>-<KEY>-T-NN-r<N>.md` (local)
- Test results: `docs/implementation/<feature>/test-results/<YYYY-MM-DD>-pr<N>.md`

## Feature PR (G4: `feature/impl-<feature>` → `main`)

### Screenshots (required: 3–4)
Taken from the web app built at the tested commit, in a real browser. At least one at a mobile viewport
(about 375 px wide). Attach them to this PR (drag and drop). Do not commit image files. Cover the main
flow and at least one error or empty state.

| # | Page / state | REQ / AC | Browser / viewport | Screenshot |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 (optional) | | | | |

### Readiness
- [ ] `main` merged into the feature branch; gates re-run after the merge
- [ ] Lint, typecheck, test and build gates pass (see AGENTS.md → Quality gates)
- [ ] Migrations (if any) apply cleanly on an empty database and on a copy of the previous schema
- [ ] Every issue PR merged into the feature branch, each with an APPROVED `/doe-review` round
- [ ] Test results verdict: **Ready for merge**, at the head commit of this PR (or the commits since are re-tested)
- [ ] Every defect closed, or accepted in writing by the developer (link)
- [ ] Docs match the code (update rule 4); no document left `In Review`

### Traceability
- Closes # (one line per issue of the feature)
- Covers: every <KEY>-REQ-NN of the feature (see the feature README matrix)
- Test results: `docs/implementation/<feature>/test-results/<file>.md` (every QA round)
