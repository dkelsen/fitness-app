---
name: git-workflow
description: This repo's trunk-based branching rules. Use before committing, branching, pushing, or opening a PR.
---

# Git workflow

**Trunk-based**: `main` is the trunk, the only long-lived branch, and what production deploys from. Changes reach it only through a PR from a short-lived branch; GitHub blocks direct pushes.

Where a change lands depends on what it is and whether it has already been **reviewed**:

| Change                                                                                                                             | Where it lands                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Decisions: `GLOSSARY.md`, `docs/adr/`, specs                                                                                       | After the human approves the diff: in a PR, or on a spec branch (below).   |
| Agent instructions (`AGENTS.md`, `CLAUDE.md`, skills, `skills-lock.json`, `.claude/settings*`), made with the human in the session | After the human approves the diff: in a PR, or on a spec branch (below).   |
| Agent instructions changed by an agent on its own initiative                                                                       | PR path.                                                                     |
| Implementation: code, config, migrations                                                                                           | PR path.                                                                     |
| Research findings and prototypes                                                                                                   | Throwaway branch, pushed, never merged (e.g. wayfinder's `research/<name>`). |

**Spec branch**: a decision or instruction that comes from planning a spec lands on that spec's feature branch, with the spec's code, so it reaches `main` with the code it describes. Create the branch if the work hasn't started. The human picks a PR or the spec branch; when unsure, ask.

**Approval** covers the exact text the human saw. A request to move, apply or commit a change is not approval of wording they haven't seen; show the current diff first. A hook (`scripts/agent-commit-guard.sh`) asks the human before any commit that includes these files.

**PR path**: short-lived branch → PR → approved review **and** green CI → merge → delete the branch. CI runs the automated checks; the review is a separate approval. A PR merges only when both pass.

Branch names and commit messages follow the `conventional-git` skill.

The change is done when it is in an open PR or on its spec branch, and no other branch holds a decision.
