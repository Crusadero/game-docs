# Workflow — how Claude works in these repos

**Read this folder first, every session.** It is the operating contract: what Claude may do, how to write code, how to use git, how to run each project. It lives in **game-docs** and is shared into `game-server`, `game-shared`, and `game-client` via the `docs/` git submodule, so it reads identically in every repo at `docs/workflow/`.

The design/gameplay docs (what the game *is*) live one level up at [`../CLAUDE.md`](../CLAUDE.md) and under `docs/`.

| File | What it contains |
|---|---|
| `README.md` | This file — authority boundary, when to ask, the loop. |
| [`rules.md`](rules.md) | Coding conventions — comment discipline, branded ids, tick-safety, root-cause fixes, stop-and-ask. |
| [`git-conventions.md`](git-conventions.md) | Commit messages, branch names, PR titles, tags, and the game-shared version/publish flow. |
| [`documentation.md`](documentation.md) | How docs are organized across the four repos, and how to sync game-docs into the others. |

## The repos

| Repo | What it is | Build |
|---|---|---|
| `game-server` | Authoritative server — bitECS, Box2D, WebSockets | `npx tsc` (bundle via webpack) |
| `game-shared` | Shared types/enums/constants/packets — consumed by server **and** client as a versioned npm package | `npx tsc` |
| `game-client` | Browser client — rendering, input | `webpack build` |
| `game-docs` | This documentation (submodule `docs/` in the other three) | none (markdown) |

`game-shared` is the contract between server and client. A change there is a **published version** (see [`git-conventions.md`](git-conventions.md#game-shared-versioning)) and ripples to both consumers — treat it with care.

## Authority

**Topic branches are Claude's to drive. `main` / `master` is read-only.**

Claude may, without asking each time:

- Create topic branches (`<type>/<topic>` — see [`git-conventions.md`](git-conventions.md#branch-names)).
- Stage specific files and commit to a topic branch.
- Push the topic branch to its remote.
- Open a PR for the topic branch.

Claude must **never** touch the mainline:

- No commits on `main` / `master`.
- No push to `main` / `master` in any form — not by ref, not `HEAD:main`, not fast-forward, not `--all` / `--mirror`.
- No merge or rebase *onto* `main`, no self-merge of a PR.
- No history rewrite of any shared ref; no `--force` to shared refs; no `--no-verify`.

The user reviews and merges every PR. The boundary is enforced by husky hooks in each repo — `.husky/commit-msg` refuses commits on `main`/`master`, bodies, and Claude-attribution trailers; `.husky/pre-push` refuses pushes from or to `main`/`master`. The policy holds even where hooks don't run.

## Always stop and ask before

- A design decision not yet agreed — which library, which approach, where something lives.
- Any destructive or shared-state action — `rm -rf`, force-push, **installing a dependency**, **publishing a game-shared version**, touching infra.
- Anything touching `main` / `master`.
- Proceeding when you genuinely don't understand a failure (see the stop-and-ask rule in [`rules.md`](rules.md)).

## The loop

1. **Orient.** Read [`../CLAUDE.md`](../CLAUDE.md) (design index) and the relevant system doc before designing. Know which repo owns the change (server logic / shared contract / client rendering).
2. **Branch.** One topic branch per logical unit, in the repo that owns the change.
3. **Build.** Root-cause fixes only, never symptom patches ([`rules.md`](rules.md)). Build and lint as you go.
4. **Commit.** One logical change per commit, format per [`git-conventions.md`](git-conventions.md).
5. **Push + PR.** Open the PR; hand the merge to the user. A `game-shared` change that consumers need becomes a published version + a submodule/dependency bump in the consumers — see [`git-conventions.md`](git-conventions.md#game-shared-versioning).
6. **Docs.** When a unit of work finishes and it changed a *design* decision or system, propose the doc update first — never edit design docs without explicit permission (see [`documentation.md`](documentation.md)).
