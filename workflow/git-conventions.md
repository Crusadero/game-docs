# Git conventions

Single source of truth for the *format* of commit messages, branch names, PR titles, and tags across `game-server`, `game-shared`, and `game-client`. Who may do what (Claude drives topic branches, `main` is read-only) lives in [`README.md`](README.md).

Cross-reference: the **Task IDs live only in docs** rule in [`rules.md`](rules.md) forbids tracking identifiers (phase names, step numbers, section refs, ticket tags) anywhere outside docs. It applies to everything here: commit subjects, branch names, PR titles, tags.

---

## Pipeline

The end-to-end sequence for any change. Claude runs all five steps autonomously on a topic branch; the user reviews and merges.

1. **Branch.** Verify `git rev-parse --abbrev-ref HEAD` is not `main` / `master`. If it is, create or switch to a topic branch first. One branch per logical unit.
2. **Stage.** `git add <specific files>`. Never `git add -A` / `git add .` (risk of staging unrelated diffs or secrets). *(Exception: game-shared's existing merge-time version-sync hook stages `package.json`/`package-lock.json` — that's mechanical, not a content change.)*
3. **Commit.** Subject-only message, format below. One logical change per commit; multi-scope diff → split.
4. **Push.** `git push -u origin <type>/<topic>`. Never push to `main` / `master` directly — not via explicit ref, not via `HEAD:main`, not via fast-forward, not via `--all` / `--mirror`. No `--force` / `-f` to shared refs. No `--no-verify`.
5. **PR.** Open via `gh pr create` or the GitHub UI — never via `git push origin <branch>:main`. Title matches the first commit's subject. The user reviews and merges; do not self-merge.

### Forbidden actions

| Action | Why | Alternative |
|---|---|---|
| Commit while on `main` / `master` | Work happens on topic branches | `git switch -c <type>/<topic>` first |
| `git push <remote> main` / `master` (any form) | Bypasses PR review | Push topic branch, open PR |
| `git push --force` / `-f` to shared refs | Rewrites shared history | `--force-with-lease` on private topic branches only; ask first |
| `git add -A` / `git add .` | May stage secrets, generated files, unrelated work | Stage specific paths |
| `--no-verify` / `--no-gpg-sign` | Bypasses hooks the team relies on | Fix the underlying issue |

---

## Commit messages

### Format

```
<type>(<scope>): <subject>
```

- **type** — one of the allowed types below. Required. Lowercase.
- **scope** — short kebab-case noun naming the domain or subsystem touched. Required for `feat`/`fix`/`refactor`/`test`; optional for `docs`/`chore`.
- **subject** — imperative present tense, lowercase first word, no trailing period, ≤ 72 characters total.
- **Subject only.** No body, no footer, no `Co-Authored-By`, no Claude/"Generated with" attribution. (Enforced by `.husky/commit-msg`.) If something material needs explaining, say it as conversation text, not in the commit.

### Allowed types

| Type | Use for |
|---|---|
| `feat` | New capability — a component, system, packet, factory, public API |
| `fix` | Bug fix — a previously-correct invariant was violated |
| `refactor` | Restructure without behaviour change (rename, extract, move, split) |
| `test` | Add/update tests only |
| `docs` | Documentation only (`docs/`, `*.md`, comment-only commits) |
| `perf` | Performance change, no behaviour change |
| `chore` | Build config, dependency bumps, gitignore, tooling |
| `build` | Build system / dist output |
| `ci` | CI config, git hooks |

### Scope vocabulary

Pick the scope that names the **layer/domain** touched, not the file. Reuse a scope already in `git log` before inventing a synonym. Emerging vocabulary:

- **game-server:** `ecs`, `systems`, `physics`, `network`, `core`, `world`, `tick`
- **game-shared:** `types`, `enums`, `packets`, `items`, `inventory`, `constants`, `attack`
- **game-client:** `render`, `input`, `ui`, `network`
- **docs:** the topic — `docs(workflow)`, `docs(systems)`, `docs(design)`

If a commit genuinely touches multiple unrelated areas, **split it**.

### Subject rules

- Imperative present tense (`add`, `fix`, `extract` — not `added`, `fixes`).
- Lowercase first word (acronyms like `ECS`, `JSON`, `ID` stay capitalised).
- No trailing period. ≤ 72 chars total.
- Describe the change concretely. No status language ("ship X"), no task-doc IDs.

### Examples

Good:
```
feat(types): add branded EntityId, ClientId, Tick with as* constructors
fix(ecs): drain create queue FIFO so crate loot order matches
refactor(systems): split component accessors out of update-loop systems
docs(workflow): record the topic-branch authority boundary
```
Bad (and why):
```
feature(types): logic + comments      # wrong type, vague subject
remove logs                           # no type, no scope
cleanup                               # zero information
feat: GS-1 phase 1 brands             # task ID in subject
Fixed ecs bug.                        # past tense, trailing period, no scope
```

---

## Branch names

```
<type>/<topic>
```
- **type** — same vocabulary as commit types.
- **topic** — kebab-case, concrete-technical, ≤ 50 chars. The thing being built, not a ticket ID.

Good: `feat/branded-ids`, `refactor/server-structure`, `refactor/shared-structure`, `fix/crate-loot-order`.
Bad: `branded-ids` (no type), `refactoring` (no topic), `GS-1` (task ID).

Lifecycle: one branch per logical unit; rebase on `main` before opening a PR (avoid `Merge branch 'main'` commits); delete after merge.

---

## PR titles

Match the **first commit's subject**: `<type>(<scope>): <subject>`. Same rules. The PR *body* is where context, design notes, and links to planning docs go — keep the title scannable.

---

## Tags & game-shared versioning

### Tags
Release tags only, semver. `game-shared` uses a channel suffix: `v<major>.<minor>.<patch>-master` (e.g. `v1.0.90-master`) — match the existing tag series in that repo. No descriptive suffixes like `pre-refactor`.

### game-shared versioning
`game-shared` is consumed by `game-server` and `game-client` as a **pinned GitHub dependency** (`github:Crusadero/game-shared#v1.0.x-master`). Publishing a change is a deliberate, ask-first step:

1. On a topic branch, make + commit the change (normal `type(scope): subject` commits).
2. `npm run build` (tsc → `build/src`) must pass.
3. `npm version patch|minor|major` — this commits a **bare semver subject** (e.g. `1.0.90`) and creates the tag. The commit-msg hook **exempts** that one shape; everything else must follow the format above. Use `major` for breaking type/packet changes, `minor` for additive, `patch` for fixes.
4. Push the branch + tag; open the PR. After merge, the tag is the published version.
5. **Consumers** bump their dependency to the new tag (`game-server` / `game-client` `package.json` → `#v1.0.90-master`, then `npm install`) on their own topic branches. The `docs/` submodule is bumped the same way — see [`documentation.md`](documentation.md#syncing-game-docs-into-the-repos).

Breaking changes: bump major and say so in the PR body. Server and client should stay on compatible game-shared versions.

---

## Enforcement

Two layers, per repo:

- **Husky git hooks** (committed). `.husky/commit-msg` → `lib/validate-commit-msg.mjs` enforces `type(scope): subject`, ≤ 72-char single-line subject, allowed types, required scopes, no body, no Co-Authored-By/Claude attribution, no task IDs, no vague subjects, and refuses commits on `main`/`master` (with a semver-subject exemption for `npm version`). `.husky/pre-push` → `lib/validate-push.mjs` refuses pushes from/to `main`/`master`. `.husky/pre-commit` builds (lint+typecheck) and runs the `code-reviewer` agent on the staged diff. Bypass (rare, ask first): `SKIP_PRECOMMIT=1` / `SKIP_PREPUSH=1`.
- **Review.** This doc is canonical. When in doubt, `git log --oneline -n 50` and copy the most recent same-type commit.
