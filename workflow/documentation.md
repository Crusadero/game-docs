# Documentation

How docs are organized and maintained across the four repos.

## The layout

The game is four repos; documentation is centralized in **game-docs** and shared into the other three as the `docs/` git submodule. So in any repo:

```
<repo>/
  CLAUDE.md            ← per-repo, lean: orientation + critical policies + how to run THIS repo
  docs/                ← the game-docs submodule, mounted here
    CLAUDE.md          ← shared design/navigation index (game design, systems, conventions)
    docs/              ← design tier: systems/, architecture/, GAME_DESIGN, SYSTEMS_OVERVIEW, STATUS
    workflow/          ← operational contract: README, rules, git-conventions, documentation
```

Three kinds of content, three homes:

- **Design** (`game-docs/docs/*.md`) — what the game *is*: game design, systems, architecture. Stable; changes when the design does. Shared, single-source.
- **Operational workflow** (`game-docs/workflow/*.md`) — how Claude *works*: rules, git, this file. Shared, single-source, partly enforced by hooks.
- **Per-repo orientation** (`<repo>/CLAUDE.md`) — the lean root file Claude auto-loads. Index + critical policies (Git, Documentation) + how to build/run *that* repo. It points into `docs/`; it never holds general design prose.

A per-repo `CLAUDE.md` is **not** design or workflow content — it's the index that routes to both.

## Deciding where new content goes

Does it describe the *game/system* (design → `docs/docs/`), or *how to behave* (workflow → `docs/workflow/`), or *how to run one repo* (that repo's `CLAUDE.md`)? Keep design and workflow apart — design stays stable while conventions evolve. Shared content goes in game-docs; only genuinely repo-specific notes (a repo's build commands, a repo-local gotcha) go in that repo's `CLAUDE.md`.

## Naming

Existing design docs use `SCREAMING_SNAKE.md` (`GAME_DESIGN.md`, `ATTACK_SYSTEM.md`) — match the neighbours when adding to `docs/docs/`. Workflow docs use lowercase kebab-case (`git-conventions.md`). `CLAUDE.md` and `README.md` keep their canonical casing (tooling/entry-point).

## Index discipline

Each repo's `CLAUDE.md` is its index; `docs/CLAUDE.md` indexes the design tier; this folder's `README.md` indexes the workflow tier. Adding a doc → add a one-line row pointing to it. Removing → remove the row. Renaming → update the row and every cross-reference (relative links break silently).

## Changing docs

Propose before editing: name the file and what would change, get explicit permission, then edit. This holds for **design docs** especially — they encode agreed decisions. (Routine workflow/convention tweaks as the team settles can be lighter, but still name what you're changing.) Never silently edit a design doc as a side effect of a code change.

## Syncing game-docs into the repos

The `docs/` submodule is **pinned to a specific game-docs commit** — it does not auto-follow. After a change lands in game-docs, each consuming repo opts in:

```
# 1. author + commit + push in game-docs (on a topic branch, normal PR flow)
# 2. in each consuming repo, on a topic branch:
git submodule update --remote docs
git add docs
git commit -m "docs(workflow): bump game-docs submodule"   # bare-bump; describe what changed
```

That pointer bump is how `game-server` / `game-shared` / `game-client` pick up new contract or design changes. Bump them when you want them current — not necessarily every change.

## Syncing the enforcement scripts

The hook validators (`validate-commit-msg.mjs`, `validate-push.mjs`, `parse-review.mjs`) and the `code-reviewer` agent are authored **once** here under `workflow/hooks/` and `workflow/agents/`, and **copied** into each repo's `.husky/lib/` and `.claude/agents/` (copied, not submodule-referenced, so hooks never break when `docs/` isn't checked out). When a validator changes here, re-copy it into the repos and commit (`ci: sync hook validators from game-docs`). They change rarely.
