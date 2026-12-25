---
name: git-workflow
description: Trunk-based branching rules, and names for branches, worktrees and commits. Use before committing, branching, creating a worktree, pushing, or opening a PR.
metadata:
  credits:
    - skill: conventional-git
      author: samber
      license: MIT
      source: https://github.com/samber/cc-skills/blob/50a33836b20f690c668af557bd9ef9d07a8c7ef2/skills/conventional-git/SKILL.md
---

# Git workflow

**Trunk-based**: `main` is the trunk, the only long-lived branch. Changes reach it only through a PR from a short-lived branch.

Before you create a worktree, work again in an old one, or open a PR, read `docs/agents/git.md`, if it exists, for this project's scripts and approvals.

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

**Worktrees**: create worktrees under `.claude/worktrees/`. When your PR is merged, remove your own worktree. When a PR is closed without a merge, ask the human before you remove its worktree.

## Names and commit messages

- **Branch**: `<type>/<issue>-<description>`, in lowercase with hyphens, for example `feat/138-creating-programs`. Leave out the number when there is no issue.
- **Worktree**: the branch name with `-` for `/`, for example `.claude/worktrees/feat-138-creating-programs`.
- **Commit**: Conventional Commits, `<type>(<scope>): <description>`. The scope is optional. Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`. Use the imperative, no capital, no full stop, and at most 72 characters. The body says why.
- **Issues**: put `Closes #<n>` in the footer when the commit finishes the issue, and `Refs #<n>` when it doesn't.
- **PR title**: the same format. A squash merge makes it the commit message on `main`.
- **No AI credit**: leave out `Co-Authored-By` for an AI agent and "Generated with Claude Code" in commits.

```
fix(checkout): keep the coupon after a failed payment

A failed payment cleared the cart's coupon, so the second try
charged the full price.

Closes #108
```

The change is done when it is in an open PR or on its spec branch, and no other branch holds a decision.
