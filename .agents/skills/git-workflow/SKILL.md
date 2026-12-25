---
name: git-workflow
description: This repo's trunk-based branching rules, and its names for branches, worktrees and commits. Use before committing, branching, creating a worktree, pushing, or opening a PR.
metadata:
  credits:
    - skill: conventional-git
      author: samber
      license: MIT
      source: https://github.com/samber/cc-skills/blob/50a33836b20f690c668af557bd9ef9d07a8c7ef2/skills/conventional-git/SKILL.md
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

**PR path**: short-lived branch → PR → approved review **and** green CI → merge → delete the branch. CI runs the automated checks; the review is a separate approval. A PR merges only when both pass.

**One PR per issue**: put all work for an issue in one PR.

**Owner approval**: agents edit any file without asking. A PR that changes a file in `scripts/sensitive-files.txt` merges only after the human approves its newest commit with the label `owner-approved` (`docs/agents/checks.md`). Agents never add that label or set the `owner-approval` status. The check runs from `main`, so a change to it takes effect only after merge. It guards against mistakes, not against a determined agent, because agents use the human's GitHub token.

**Worktrees**: before you create a worktree, run `scripts/prune-worktrees.sh`. It removes a worktree and its local branch only when the worktree is **clean** (no uncommitted, untracked or ignored files except build output such as `node_modules/`), no running process works in it, and its PR closed more than 24 hours ago: merged, or closed with every commit pushed. It keeps every other worktree, and anything it cannot check, so that no work is lost, and prints the reason for each. It never deletes a remote branch. Create worktrees under `.claude/worktrees/`. When your PR is merged, remove your own worktree.

**Work again in a finished worktree**: the script checks a running process only by its current directory. It does not see a session that edits files by absolute path. So before you work again in a worktree whose PR is merged or closed, run `git worktree lock <path>`. The script keeps a locked worktree. When you finish, run `git worktree unlock <path>`.

## Names and commit messages

- **Branch**: `<type>/<issue>-<description>`, in lowercase with hyphens, for example `feat/138-creating-programs`. Leave out the number when there is no issue.
- **Worktree**: the branch name with `-` for `/`, for example `.claude/worktrees/feat-138-creating-programs`.
- **Commit**: Conventional Commits, `<type>(<scope>): <description>`. The scope is optional. Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`. Use the imperative, no capital, no full stop, and at most 72 characters. The body says why.
- **Issues**: put `Closes #<n>` in the footer when the commit finishes the issue, and `Refs #<n>` when it doesn't.
- **PR title**: the same format. A squash merge makes it the commit message on `main`.
- **No AI credit**: leave out `Co-Authored-By` for an AI agent and "Generated with Claude Code" in commits. CI fails on them (`scripts/check-commit-trailers.sh`).

```
fix(sync): wait for the Auth Session refresh before a sync

On launch the device store could send a sync with a cached email
whose session had ended. The server then answered 401.

Closes #108
```

The change is done when it is in an open PR or on its spec branch, and no other branch holds a decision.
