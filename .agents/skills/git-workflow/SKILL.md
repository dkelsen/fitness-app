---
name: git-workflow
description: This repo's trunk-based branching rules. Use before committing, branching, creating a worktree, pushing, or opening a PR.
---

# Git workflow

**Trunk-based**: `main` is the trunk, the only long-lived branch, and what production deploys from. Changes reach it only through a PR from a short-lived branch; GitHub blocks direct pushes.

Where a change lands depends on what it is and whether it has already been **reviewed**:

| Change                                                                                                                                           | Where it lands                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| Decisions (`GLOSSARY.md`, `docs/adr/`, specs) and agent instructions (`AGENTS.md`, `CLAUDE.md`, skills, `skills-lock.json`, `.claude/settings*`) | PR path, or the spec branch (below). The human reviews the diff in the PR.   |
| Implementation: code, config, migrations                                                                                                         | PR path.                                                                     |
| Research findings and prototypes                                                                                                                 | Throwaway branch, pushed, never merged (e.g. wayfinder's `research/<name>`). |

**Spec branch**: a decision or instruction that comes from planning a spec lands on that spec's feature branch, with the spec's code, so it reaches `main` with the code it describes. Create the branch if the work hasn't started. The human picks the PR path or the spec branch; when unsure, ask.

**Approval**: when the human asks to see text before a commit, their approval covers the exact text they saw. A request to move, apply or commit a change is not approval of wording they haven't seen; show the current diff first.

**PR path**: short-lived branch → PR → the human's review **and** green CI → the human merges → delete the branch. CI runs the automated checks; the review is separate. A PR that touches a sensitive file also needs the human's approving review (Owner approval, below).

**One PR per issue**: put all work for an issue in one PR.

**Owner approval**: agents edit any file without asking. Agents act on GitHub as the machine account, a separate GitHub user (`docs/agents/machine-account.md`), never as the human. A PR that changes a file that `.github/CODEOWNERS` lists merges only after the human's approving review; the `main` ruleset requires it. Only the human merges: a ruleset blocks merges by anyone else. GitHub reads CODEOWNERS from `main`, so a change to it takes effect only after merge.

**Worktrees**: before you create a worktree, run `scripts/prune-worktrees.sh`. It removes a worktree and its local branch only when the worktree is **clean** (no uncommitted, untracked or ignored files except build output such as `node_modules/`), no running process works in it, and its PR closed more than 24 hours ago: merged, or closed with every commit pushed. It keeps every other worktree, and anything it cannot check, so that no work is lost, and prints the reason for each. It never deletes a remote branch. Create worktrees under `.claude/worktrees/`. When your PR is merged, remove your own worktree.

**Work again in a finished worktree**: the script checks a running process only by its current directory. It does not see a session that edits files by absolute path. So before you work again in a worktree whose PR is merged or closed, run `git worktree lock <path>`. The script keeps a locked worktree. When you finish, run `git worktree unlock <path>`.

Branch names and commit messages follow the `conventional-git` skill.

The change is done when it is in an open PR or on its spec branch, and no other branch holds a decision.
