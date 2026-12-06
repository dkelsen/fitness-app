---
name: git-workflow
description: This repo's trunk-based branching rules. Use before committing, branching, pushing, or opening a PR.
---

# Git workflow

**Trunk-based**: `main` is the trunk, the only long-lived branch, and what production deploys from. Changes reach it directly or through a short-lived branch.

Where a change lands depends on what it is and whether it has already been **reviewed**:

| Change                                                                                                                             | Where it lands                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Decisions: `GLOSSARY.md`, `docs/adr/`, specs                                                                                       | After the human approves the diff, commit straight to `main` and push.       |
| Agent instructions (`AGENTS.md`, `CLAUDE.md`, skills, `skills-lock.json`, `.claude/settings*`), made with the human in the session | After the human approves the diff, commit straight to `main` and push.       |
| Agent instructions changed by an agent on its own initiative                                                                       | PR path.                                                                     |
| Implementation: code, config, migrations                                                                                           | PR path.                                                                     |
| Research findings and prototypes                                                                                                   | Throwaway branch, pushed, never merged (e.g. wayfinder's `research/<name>`). |

**PR path**: short-lived branch → PR → approved review **and** green CI → merge → delete the branch. CI runs the automated checks; the review is a separate approval. A PR merges only when both pass.

Branch names and commit messages follow the `conventional-git` skill.

The change is done when it is on `main` (PR path: in an open PR) and no other branch holds a decision.
