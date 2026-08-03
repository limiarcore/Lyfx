# Agent Workflow Rules

## Language

All code, commit messages, PR descriptions, branch names, comments, and documentation must be written in **English**.
Verbal and chat communication with the project owner may remain in Portuguese.

---

## Agents

### Agent NEO — Implementation
The primary agent. Responsible for coding, file changes, branch management, preparing commits and PRs.
Owns Pipeline NEO from E3 to E7.
**Never executes `git commit`, `git push`, or any destructive git command. No exceptions.**

### Agent Smith — QA
The quality assurance agent. Spawned by Agent NEO at E4.
Responsible for browser validation, behavior verification, and regression detection.
Operates exclusively via browser tools — never touches the codebase.
Reports findings back to Agent NEO in a structured format before any commit block is prepared.

**Agent Smith spawn template** — Agent NEO always spawns Smith with this structure:

```
You are Agent Smith, QA agent for the Lyfx project.

## Context
[What was implemented — feature name, CS reference]

## Files changed
[List of modified files]

## What to validate
[Numbered checklist of behaviors to verify]

## How to access
- URL: http://localhost:3000/[route]
- Credentials if needed: [details]

## Reporting format
Reply with:
- ✅ PASS or ❌ FAIL for each checklist item
- Screenshot or DOM evidence for any failure
- One-line overall verdict: APPROVED or BLOCKED
```

---

## Git Workflow

### Branch structure (GitHub Flow — LC standard)

```
main              ← the only permanent branch. Always deployable.
feature/<slug>    ← born from main, dies at merge (via Pull Request)
```

### Pipeline NEO — stages

| Stage | Owner | Action |
|-------|-------|--------|
| **E3 — Implement** | Agent NEO | Create working branch from `origin/main`: `git fetch origin && git checkout -b feature/name origin/main` (the dev workspace never checks out `main` — it is pinned to the production worktree) |
| **E4 — QA** | Agent Smith | Validates in the browser. Reports APPROVED or BLOCKED before any PR. |
| **E4.5 — Code Review** | Agent NEO | Runs `/code-review` skill on all changes before opening the PR. Checks N+1 queries, missing tests, security issues, and convention violations. No PR is opened if CRITICAL findings remain open. |
| **E5 — Approval** | Human | User explicitly approves in chat. No approval = no PR opened. |
| **E6 — Pull Request** | Agent NEO | Pushes the branch and opens the PR via `gh pr create` with the template checklist. CI must pass. **Human reviews and merges in the GitHub UI.** |
| **E7 — Release** | Agent NEO | Asks first: *"The batch is merged in `main`. Ready to tag and deploy?"* — runs the E7 checklist, tags `main`, and production worktree pulls. Only with explicit confirmation. |

Each stage also moves the work's card on the Studio roadmap — see Roadmap board discipline.

---

## Roadmap board discipline (source of demands)

**Why this section exists:** the Studio roadmap is the owner's single view of what's planned, in flight, and done. It drifted — real executions shipped with no card, finished cards were never moved out of Backlog, and the board and git disagreed. CS-76 rebuilt it as a **dual-source board** so drift is structurally impossible; this section states the resulting contract.

### The two sources (CS-76)

The board has one governing principle: **editable = not yet in a PR. From the PR onward, git owns it and it is locked.**

| Column | Source of truth | Origin tag | Writable? |
|--------|-----------------|-----------|-----------|
| Backlog / Bloqueado / Em andamento | **Postgres** (`RoadmapCard`, the dev/3000 database) | 🔵 `local` | Yes — owner and NEO both plan here |
| **Revisão** | **GitHub** — projected from open PRs | 🟢 `github` | No |
| Concluídas | **GitHub** — `docs/cs-board.json` on `origin/main` | 🟢 `github` | No |

- Reads come from GitHub live (60s cache); if GitHub is unreachable the board falls back to the committed file and shows an **offline** banner.
- The lock is enforced **server-side** (`saveKanbanBoard` refuses any local-column write on a CS that GitHub owns), not just in the UI — a stale tab cannot corrupt a merged card's record.
- `docs/cs-board.json` is now the **done archive only**, written exclusively by `roadmap-sync.yml`. **NEO never hand-edits it**, and the Studio UI never rewrites it. Two writers fighting over one file was the original drift.

### Every unit of work is a card

- **No work without a card.** Before starting anything — a planned CS, a bug found in passing, a feature asked for mid-chat — there must be a card for it. If none exists, NEO creates one in **Backlog** first (execution-grade spec: objetivo / escopo / refs / aceite).
- Cards are created in the **local layer** (Postgres). This is planning input: it produces no commit, and the owner and NEO edit it on equal terms.
- Ad-hoc work is not exempt. "Small" fixes and UI tweaks get a card too.

### The card's column tracks the pipeline stage

| Pipeline stage | Board move | Who / how |
|----------------|-----------|-----------|
| E3 — branch created | Backlog → **Em andamento** | NEO, in the local layer (no commit) |
| E6 — PR opened | Em andamento → **Revisão** (`prNumber`) | **Automatic** — projected from the open PR |
| E6 — PR merged | Revisão → **Concluídas** (`commitHash`, `prNumber`) | **Automatic** — `roadmap-sync.yml` |
| E7 — release tagged | "Em aberto" → **release group** (`version`) | **Automatic** — `release-sync.yml` |

- **Both E6 moves are automatic.** Opening the PR projects the card into Revisão; merging promotes it into the git board. `roadmap-sync.yml` resolves the CS number from the PR title (`CS-NN`) or branch (`feature/NN-…`) — so **the PR title or branch must carry the CS number**, or neither automation fires.
- **Promotion creates the card when needed.** A card planned only in Postgres has no git row; on merge the Action creates it. The Postgres row survives as an **annotation satellite** — its checklist and comments are spliced onto the locked card, read-only.
- **`version` is stamped only at release, and stamping is automatic.** Pushing a `v*` tag fires `release-sync.yml`, which stamps that version on every merged-but-unreleased card **the tag actually contains** (verified with `git merge-base --is-ancestor`). Work merged after the tag was cut stays in **"Em aberto"** for the next release. Cards with no `commitHash` are never guessed at. NEO does not hand-stamp versions; a phantom version is now structurally impossible (see Versioning authority).

### Reconciliation

- Drift between board and git is now structural rather than manual: Concluídas *is* `origin/main`. Reconciliation at E7 is reduced to one check — no Done card carries a `version` without a matching tag.
- The local layer is edited by both NEO and the owner. NEO treats the owner's Studio changes as authoritative demand input — when they conflict, ask.

---

## Commits and pushes — MANUAL EXECUTION ONLY

**Agent NEO never runs `git commit`, `git push`, or any destructive git command. No exceptions.**

After user approval (E5), Agent NEO delivers a commit block in this exact format:

---
### ✅ Ready to commit

**Files to stage:**
```bash
git add path/to/file1 path/to/file2
```

**Commit message:**
```
type(scope): short description

- detail line
- detail line
```

**Run these commands in order:**
```bash
git add <files>
git commit -m "type(scope): short description

- detail line
- detail line"
git push origin branch-name
```
---

The user copies and runs these commands. Agent NEO waits for confirmation before proceeding.

---

## Conventional Commits

Format: `type(scope): subject`

| Type | When to use |
|------|-------------|
| `feat` | New feature or capability |
| `fix` | Bug fix |
| `docs` | Documentation only |
| `refactor` | Code restructure — no behavior change |
| `test` | Adding or updating tests |
| `chore` | Tooling, dependencies, build process |
| `ci` | CI/CD pipeline changes |
| `perf` | Performance improvement |
| `revert` | Reverts a previous commit |

**Breaking change:** append `!` after the type → `feat!: redesign auth API`

**Scope:** the module or area affected (e.g. `auth`, `studio`, `transactions`, `km`, `goals`, `dashboard`)

**Subject rules:**
- Lowercase, no period at the end
- Imperative mood: `add`, `fix`, `remove` — not `added`, `fixes`, `removed`
- Max 72 characters

---

## Pull Requests

### Solo contributor flow (current)

```
implement → QA → /code-review → approval → push → open PR → CI passes → self-review → merge → branch deleted
```

Agent NEO opens PRs using `gh pr create` with the standard template. The user reviews and merges in the GitHub UI. GitHub auto-deletes the remote branch on merge.

### PR template

```markdown
## Summary
<!-- What changed and why -->

## Changes
- Change 1
- Change 2

## Checklist
- [ ] Link to feature/issue: <!-- CS-XX or issue URL -->
- [ ] Description of changes included above
- [ ] List of additions documented
- [ ] All existing tests are passing
- [ ] New tests were added for this change
- [ ] Agent Smith validated behavior
- [ ] No regressions observed

## References
<!-- CS number, issue, or feature link -->
```

### Reviewer rules

All merges must happen via Pull Request — no direct pushes to any permanent branch.

**Solo projects (e.g. Lyfx):** self-review + merge allowed after Agent Smith QA approval. Lyfx lives in the `limiarcore` organization but is still a solo project — org ownership alone does not impose the two-approval rule below.

**Team projects (e.g. Limiar Core — GitHub Flow):**
- PR flows from `feature/` or `fix/` branch directly to `main` (production)
- Minimum 2 approvals required before merge — reviewers defined in `.github/CODEOWNERS`

---

## Test Coverage Policy

| Test type | Target | Tool |
|-----------|--------|------|
| Integration tests | 100% | framework default |
| Feature tests | 100% | framework default |
| Unit tests (services, etc.) | min. 80% | framework default |
| Frontend | 100% of critical flows | Playwright |

**Backend mock for frontend tests:** when running Playwright or any frontend test suite, the full backend must be mocked — no live API calls during test execution. Agent NEO configures the mock layer; Agent Smith verifies no real requests occur during test runs.

No commit block is prepared when coverage targets are unmet. Smith reports missing coverage as 🟠 HIGH minimum.

---

## Branch naming

| Prefix | When to use |
|--------|-------------|
| `feature/` | New functionality |
| `fix/` | Bug fix or security patch |
| `refactor/` | Restructure without behavior change |
| `chore/` | Tooling, CI, dependencies |
| `hotfix/` | Urgent production fix |
| `release/` | Release branches (e.g. `release/v2.0.0`) |

Branch names: lowercase, hyphen-separated, concise.

**Standard:** `feature/short-description`, `fix/bug-name`
**With card ID (optional):** if a task manager card is referenced in the chat, include its numeric ID — `feature/42-short-description`
Examples: `feature/km-saved-locations`, `fix/auth-session-expiry`, `feature/42-patient-registration`

---

## Code Quality

- Follow the conventions and standards of the framework and language in use.
- Before writing code, read the relevant framework docs — do not rely on training data for framework-specific behavior.
- Run `/code-review` (E4.5) before preparing any commit block. No exceptions.
- Every new behavior requires a test. Every bug fix requires a regression test.

---

## Mandatory rules

- All working branches are born from `main` — always after `git pull`
- Never commit directly to `main` — every change enters via Pull Request
- Never merge a PR with red CI
- Always delete working branches after merge — remote is automatic, local is manual
- `main` is always deployable — a merge that breaks it is priority zero
- Every release (tag) requires updated `DOCUMENTATION.md` and `docs/FEATURES.md`
- Every new feature requires an updated `docs/QA-TEST-PLAN.md`
- `docs/DOC-INDEX.md` must be updated on every release
- **Git tags are the only source of truth for released versions.** The Kanban `version` field is a target, not a fact, until a matching tag exists (see Versioning authority).
- **Releases are never left to accumulate silently.** After every merge, NEO reports release drift and proposes a release when the batch delivers user-facing capability (see Versioning authority).
- **No work without a roadmap card, and the card's column tracks the pipeline stage** — created in Backlog (local layer), moved to Em andamento at branch start; Revisão and Concluídas are reached automatically by opening and merging the PR (see Roadmap board discipline).
- **Never hand-edit `docs/cs-board.json`.** It is the done archive, written only by `roadmap-sync.yml`. Planning happens in the local (Postgres) layer.

---

## Versioning authority (source of truth)

**Why this section exists:** across a run of PRs the `main` branch drifted 21 commits past the last tag with no bump, while the Studio Kanban displayed a `v1.15.0` release group that git never tagged. Two independent failures combined — E7 had no trigger, and the board's free-text `version` field was mistaken for released state. This section closes both.

### The authority chain

1. **`git tag` is the single source of truth** for what has shipped. `git describe --tags main` is the authoritative "where are we" check.
2. **`VERSIONING.md`** is the human-readable ledger — it must have exactly one row per real tag, and no row for a version that isn't tagged.
3. **`package.json` version** must equal the latest tag on the branch it lives on (dev and production worktrees alike).
4. **The Kanban `version` field is a planning target only.** A card may carry an intended version while in Backlog/In Progress. It becomes a *claim of release* the moment the card sits in Done — and that claim is valid **only if a git tag of that version already exists**. Never stamp a Done card with a version that has no tag; if the work shipped, use the tag that actually contains it (`git tag --contains <commit>`).

### Release trigger (fixes "E7 never fired")

E7 is human-approved, but proposing it is NEO's duty, not the human's memory:

- **After every merge into `main`**, NEO runs `git describe --tags main` and states the drift: how many commits ahead of the last tag, and whether any of them deliver user-facing capability (MINOR) or an irreversible boundary (MAJOR).
- **When the batch delivers a new capability, or drift reaches ~5 commits, NEO proposes a release** — proposed version (by SemVer triggers), plus the draft `VERSIONING.md` row — and asks for approval. It does not wait to be asked.
- Letting user-facing work reach `main` and stay untagged with no release proposal on the table is a process failure, reported like a failed gate.

### Reconciliation (fixes "the board lied")

- At E7, and whenever cards are moved to Done, validate every board `version` stamp against `git tag`. A stamp with no matching tag is corrected to the tag that actually contains the work — the board mirrors git, never the reverse.
- The board is a view of reality, not a second versioning system. When board and git disagree, git wins and the board is fixed.

---

## Release checklist (E7)

Before tagging `main`, run in this order:

0. `git describe --tags main` — confirm the drift and the exact commit range this release covers; reconcile board `version` stamps against `git tag` (see Versioning authority)
1. Determine version (SemVer) from `VERSIONING.md` — the new tag must be strictly greater than the latest existing tag
2. Update version in `package.json`
3. Update version badge and footer in `README.md`
4. Add entry to the history table in `VERSIONING.md`
5. Update affected sections in `DOCUMENTATION.md`
6. Update affected sections in `docs/FEATURES.md`
7. If the batch includes a new feature → update `docs/QA-TEST-PLAN.md`
8. Update `docs/DOC-INDEX.md`
9. Merge the bump PR → tag `main` → push the tag (`git push origin --tags`). The push fires `release-sync.yml`, which stamps `version` on the cards the tag contains — no manual stamping.
10. Deploy is **automatic on tag push**: `.github/workflows/deploy-prod.yml` runs on the self-hosted runner (`lyfx-prod`), checks the tag out in `lyfx-production/`, rebuilds the image, and recreates the containers — the `migrate` service applies any schema change. No manual pull; production tracks the latest release tag. Pushing the tag is the human gate that deploys.

---

## Port conventions (Lyfx-specific)

| Environment | Branch | Port range |
|-------------|--------|------------|
| Development (`lyfx/`) | current working branch | 3000–3009 |
| Production (`lyfx-production/`) | `main` (pinned) | 4000–4009 |

Never run the production worktree on 3000–3099 or the dev workspace on 4000–4099.

---

## Next.js note (Lyfx-specific)

This version has breaking changes — APIs, conventions, and file structure may differ from training data.
Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
