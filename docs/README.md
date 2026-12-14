# Documentation

How this project documents work for the AI development workflow
(Claude Code = research, planning and docs · the implementer (Cursor or OpenCode CLI, chosen per Issue) = implements approved Issues ·
Developer = approver · GitHub = source of truth for tasks and status).

## Layout

| Path | Contents |
|---|---|
| `project/` | Project-wide reference describing the code as it is now: [overview](project/overview.md), [architecture](project/architecture.md), [tech stack](project/tech-stack.md), [coding conventions](project/coding-conventions.md), [development setup](project/development-setup.md) |
| `implementation/_templates/` | Reusable templates for feature documents |
| `implementation/<feature_slug>/` | One folder per feature; slug matches `TODO(doe-init): API feature module root<feature_slug>`. `shared/` holds cross-feature work |
| `implementation/<feature_slug>/api/` | Backend API documents, kept verbatim |
| `implementation/<feature_slug>/design/` | The feature's FigCraft file (`<feature_slug>.figcraft`), or HTML design files when FigCraft was unavailable and the developer approved the HTML fallback. Never PNG/JPG |
| `implementation/<feature_slug>/handoffs/` | the implementer (Cursor or OpenCode CLI) handoffs, one per GitHub Issue: `<issue#>-<KEY>-T-NN.md` |
| `implementation/<feature_slug>/reviews/` | Code review reports, one per review round: `<issue#>-<KEY>-T-NN-r<N>.md` (see Code review) |
| `implementation/<feature_slug>/test-results/` | One file per PR (`<YYYY-MM-DD>-pr<N>.md`) or per QA round before the feature PR exists (`<YYYY-MM-DD>-qa-r<N>.md`) |
| `implementation/<feature_slug>/legacy/` | Docs written before this structure. Kept unchanged for reference |
| `decisions/adr/` | Architecture Decision Records: `NNNN-<kebab-title>.md`, numbered from 0001 |

Related files outside `docs/`: `AGENTS.md` (must/never rules for agents), `CONTEXT.md` (domain glossary),
`README.md` (build and run).

Templates (`implementation/_templates/`, `decisions/adr/0000-template.md`), handoffs and review reports are
local to the AI workflow (excluded in `.git/info/exclude`, set up by `/doe-init`).

Rules:
- Only create the documents a piece of work needs. Existing features get a folder when new work touches them.
- One fact, one place. `AGENTS.md` holds the must/never rules; `project/` explains them; `CONTEXT.md` defines terms.
- Task status lives in GitHub Issues and PRs only, never in docs.

## Ownership

| Document | Author | Approver | Gate |
|---|---|---|---|
| `project/*` | Claude | Developer | On change |
| Feature README | Claude | — | Kept current by Claude |
| Requirements, API Spec, User Flow, UI/UX Spec | Claude | Developer | G1 |
| UI design (screens and states in FigCraft, or HTML in `design/` as approved fallback) | Claude | Developer | G1 |
| Architecture, API Mapping, ADR | Claude | Developer | G2 |
| Implementation Plan, Task Breakdown, Testing Strategy | Claude | Developer | G3 |
| QA Test Cases | Claude | Developer, after QA agrees (relayed by the developer; see Sharing with QA) | G3 |
| Handoff | Claude (brief), the implementer (Cursor or OpenCode CLI) (completion report) | — | Derived from approved docs |
| Code Review report | Claude (`/doe-review`) | — | Before the issue PR is opened |
| Test Results | the implementer (Cursor or OpenCode CLI) (automated), Claude (review; copies QA results from the shared sheet), QA (manual) | — | Reviewed in the PR (G4) |

## Status and approval

Every feature document except handoffs, code review reports and test results starts with front matter
(review reports carry their own front matter and review status; see Code review):

```yaml
---
title: <Document title>
feature: <feature_slug>
key: <KEY>
doc_type: <requirements | architecture | ...>
status: Draft            # Draft | In Review | Approved | Superseded
owner: Claude Code
approver: <developer GitHub handle>
approved_in: <PR link>
updated: YYYY-MM-DD
related: [<KEY>-REQ-01, ADR-0001, #123]
---
```

## Branches

Each feature gets a feature branch `feature/impl-<feature-slug>`, created from `main` before the
first docs PR. All of the feature's work goes into it; nothing of the feature goes into `main`
directly.

| Branch | From | PR into | Approved by | Merged by |
|---|---|---|---|---|
| `feature/impl-<feature-slug>` | `main` | `main`, once every issue is done | Reviewer(s) the developer picks — G4 | A human |
| `docs/<feature-slug>` | feature branch | feature branch | Developer — G1–G3 | The developer |
| `<prefix>/<issue#>-<slug>` | feature branch | feature branch | Developer | The developer |

- Keep the feature branch current with a merge PR from `main` into it. Never rebase it.
- Work outside a feature (a standalone bug fix or chore) still branches from `main` and targets `main`, with G4 reviewer approval.

**Docs approval (G1–G3) = the developer's approval only. No reviewers are needed.** Claude opens a
docs-only PR into the feature branch (`docs(<feature>): …`) with the documents set to `In Review` and no
reviewers requested. When the developer approves, in chat or on the PR, Claude sets
`status: Approved` and `approved_in: <PR>` and may create the GitHub Issues right away.
The developer merges the docs PR.

**Issue approval = the developer's approval only.** Each issue PR into the feature branch is
approved and merged by the developer.

**Code approval (G4) = reviewer approval.** A code PR into `main` or the release branch (the feature branch
PR, or work outside a feature) needs approval from the reviewer(s) the developer picks
(@Doe-P; ask each time) before a human merges it.

| Gate | Documents | Unblocks |
|---|---|---|
| G1 | Requirements, API Spec, User Flow, UI design, UI/UX Spec, feature KEY | Architecture (only after G1 is approved) |
| G2 | Architecture, API Mapping, ADRs | Planning |
| G3 | Implementation Plan, Task Breakdown, Testing Strategy, QA Test Cases | Creating GitHub Issues |
| G4 | Feature branch → `main` PR + Test Results | Merge after reviewer approval (humans merge) |

A gate cannot be approved while an open question in requirements.md with `Blocks` set to that gate
(or an earlier one) is unanswered.

**Gates are sequential.** Work on a gate's documents starts only after the previous gate is approved.
No Architecture, API Mapping or ADR before G1 is approved, no planning before G2, no Issues before G3.
G3 also needs every **Must** acceptance criterion covered by a task and a test (Testing Strategy, section 4).

### G1 steps
1. Requirements draft: REQ + AC, goals and non-goals, open questions.
2. User Flow: screens in order, alternative and error flows.
3. API Spec, in parallel with steps 4–5 when the feature calls an API.
4. UI design in FigCraft (through its MCP): create every screen and every state from the User Flow (initial, loading, success, failure, empty), using the existing theme and widgets. If FigCraft is unavailable, stop and ask the developer before using the HTML fallback (`design/<screen>.html`). Never export PNG/JPG; the design lives only in FigCraft or HTML.
5. UI/UX Spec: link each screen and state to its frame id (or HTML file and section) and REQ; list copy and validation messages.
6. Docs PR with all G1 documents `In Review` → developer approves → Claude sets them `Approved`.
   Frames (or HTML files) are marked "Ready for dev" only after this approval. A design changed later sends the UI/UX Spec back to `In Review` (update rule 1).

Small features may combine G2 and G3 in one docs PR if the developer agrees for that feature.
G1 is always approved on its own, before any G2 work starts.

### G4 steps
1. Every issue PR is merged into the feature branch, each with an APPROVED `/doe-review` round.
2. Sync: merge `main` into the feature branch (merge PR, never rebase), then re-run every gate in AGENTS.md.
3. QA: when the developer asks, Claude shares the test cases (see Sharing with QA). QA tests a build of one named commit.
4. Defects: each Fail becomes a bug issue (severity on the code review scale). It is fixed like any issue: branch
   `bugfix/<issue#>-<slug>` from the feature branch, handoff, `/doe-review`, PR into the feature branch. Then QA
   re-runs only the affected test cases, and Claude adds them to the test results.
5. Re-test rule: any commit after the tested commit (fix, merge from `main`) needs the gates re-run and
   the affected test cases re-tested, recorded under "Re-test after new commits" in the test results.
6. Verdict: Claude sets **Ready for merge** only when the criteria in the test results template hold.
7. Feature PR: Claude fills the Feature PR section of the PR template. The developer attaches **3–4 screenshots**
   of the built app (main flow plus at least one error or empty state). They are attached to the PR, never
   committed, and are not design exports.
8. Reviewers the developer picks approve; a human merges.
9. After merge: Claude checks every feature issue is closed, completes the feature README matrix (PR, results),
   updates `project/*` if architecture, stack, conventions or setup changed (update rule 6), and reminds the developer
   to delete the feature branch.

## Code review

Every implemented issue gets an independent review **before its PR is opened**. This includes work
outside a feature (standalone `<prefix>/<issue#>-<slug>` PRs into `main`); its report goes in the
feature folder of the code it changes, or `implementation/shared/reviews/` when it spans features.

1. the implementer (Cursor or OpenCode CLI) finishes the handoff and fills in its completion report.
2. Claude runs `/doe-review <issue#>`. The review does not modify code; its only output is the report
   `implementation/<feature_slug>/reviews/<issue#>-<KEY>-T-NN-r<N>.md` (from the `code-review.md` template).
3. Status:
   - **CHANGES REQUESTED** (any Critical or Major) → fix handoff `handoffs/<issue#>-<KEY>-T-NN-fix<N>.md`
     with the Critical/Major items → the implementer (Cursor or OpenCode CLI) fixes → next round `r<N+1>`.
   - **BLOCKED** → the developer resolves what the report names (missing requirement, gate cannot run, …),
     then Claude re-runs `/doe-review` as round `r<N+1>`. No PR without an APPROVED round.
   - **APPROVED** (0 Critical, 0 Major, all gates pass, every acceptance criterion verified) → open the
     issue PR.
4. When the PR is opened, Claude posts the **full report of every round** as PR comments (oldest first).
   The report files stay local; the PR comments are the record.

| Severity | Meaning | Blocks |
|---|---|---|
| Critical | Requirement unmet or wrong logic; crash; security, money or data loss; gate fails | Yes |
| Major | Breaks a documented project rule (below); required test missing; unhandled edge case with user impact; leak; scope creep | Yes |
| Minor | Duplication, naming, missed reuse, small missing test scenario; departs from a neighbouring-code pattern that is not documented | No |
| Nit | Preference or polish | No |

A documented project rule is one written in AGENTS.md, `project/`, rules or lint config. A consistent
pattern of neighbouring code that is not documented counts as Minor at most. Anything else is an opinion (Nit).

## Sharing with QA

QA has no GitHub access. `qa-test-cases.md` in the repo is the only source; any copy QA sees is a snapshot.

- **G3 approval:** the developer reviews the test cases with QA in any way they choose, then tells Claude that QA
  agreed. Claude records it in the front matter (`qa_agreed: <date>, <channel>`) and the developer approves G3 as usual.
- **Testing:** Claude shares the test cases with QA **only when the developer asks**. Claude then creates or
  updates a Google Sheet: one row per test case (ID, Covers, Title, Preconditions, Steps, Expected, Env, Platform)
  plus columns for QA to fill in (Result: Pass / Fail / Blocked, Device / OS, Tester, Date, Notes). The sheet names
  the commit it was made from. Without a Google Drive connector, Claude writes a CSV with the same columns
  for the developer to upload. When the developer asks for Markdown, Claude instead writes a Markdown snapshot
  (one section per test case, with the same fill-in fields) outside the repo, for the developer to send.
- **Results:** when QA is done, Claude copies the results from the sheet into `test-results/<YYYY-MM-DD>-pr<N>.md`.
  The test results file is the record, not the sheet.
- A test case changed after sharing is changed in the repo first (update rule 1), then shared again on request.

## Update rules

1. Changing an Approved document sets it back to `In Review`, adds a changelog line, and needs a new docs PR. Typos and broken links don't.
2. A requirement change after Issues exist: Claude updates the affected tasks and handoffs and comments on each affected Issue.
3. An ADR is `Proposed` while its docs PR is in review and becomes `Accepted` when G2 is approved (Claude sets it
   with the other documents). Accepted ADRs are never rewritten. Write a new ADR and mark the old one `Superseded by ADR-XXXX`.
4. If the implementation differs from the docs, the code PR updates the affected document in the same PR.
5. Claude updates the feature README traceability matrix when an Issue is created, a review round ends, a PR is opened or merged, and test results are added.
6. `project/*` changes only when a PR changes project-wide architecture, stack, conventions or setup.
7. Backend answers are recorded in requirements.md (Open questions → Answer) with date and channel, then propagated per rule 1.

## Traceability

| Item | Format | Example |
|---|---|---|
| Feature key | 3–5 uppercase letters, proposed in the feature README, approved at G1 | `BILL` |
| Requirement | `<KEY>-REQ-NN` | `BILL-REQ-03` |
| Acceptance criterion | `<KEY>-REQ-NN/AC-N` | `BILL-REQ-03/AC-2` |
| Decision (feature scope or behaviour, in requirements.md) | `<KEY>-D-NN` | `BILL-D-02` |
| Open question | `<KEY>-Q-NN` | `BILL-Q-05` |
| Task | `<KEY>-T-NN` | `BILL-T-02` |
| Test case | `<KEY>-TC-NN` | `BILL-TC-07` |
| ADR (technical decision that departs from `project/`, or a new dependency or pattern) | `ADR-NNNN` | `ADR-0001` |

- **Issue:** title `[BILL-T-02] <title>`; body links requirement IDs, the task section and the handoff path; labels `type:task`, `agent:cursor` or `agent:opencode` (the implementer of that Issue), `status:*`.
- **Issue status:** each Issue carries exactly one `status:*` label while it is open; Claude moves it at each step.

  | Label | Set when |
  |---|---|
  | `status:needs-approval` | A feature or bug request waits for the developer (before G1) |
  | `status:ready` | The Issue is created from an approved task breakdown (G3) |
  | `status:in-progress` | Claude has written the handoff and started the implementer; it stays through review and fix rounds |
  | `status:in-review` | The issue PR into the feature branch is open (after an APPROVED review round) |
  | `status:merged` | The issue PR is merged into the feature branch; the Issue stays open |

  The feature PR into `main` closes the Issues (`Closes #<issue>`, see below); remove the status label then.
- **Branch:** `<feature|bugfix|refactor|chore>/<issue#>-<slug>` from the feature branch `feature/impl-<feature-slug>` (see Branches)
- **Handoff:** `handoffs/<issue#>-<KEY>-T-NN.md`; fix handoff after review round N: `handoffs/<issue#>-<KEY>-T-NN-fix<N>.md`
- **Code review:** `reviews/<issue#>-<KEY>-T-NN-r<N>.md` (local); full text in the PR comments. The feature README
  matrix links the PR, not the local files.
- **Commits:** `type(scope): subject (#<issue>)`
- **Issue PR (into the feature branch):** `Closes #<issue>`, `Implements: <KEY>-T-NN`, `Covers: <KEY>-REQ-NN`, link to test results.
- **Feature PR (feature branch → `main`):** `Closes #<issue>` for every issue of the feature (GitHub closes issues only on merge into `main`), links to all test results.
- **Test Results:** names the PR (or QA round) and the tested commit; each test case row names its requirement / AC.
- **Feature README:** the traceability matrix joins all of these.

`grep -r BILL-REQ-03 docs/` finds every reference to a requirement.
