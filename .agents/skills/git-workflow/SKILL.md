---
name: git-workflow
description: This repo's trunk-based branching rules. Use before committing, branching, pushing, or opening a PR.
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

**Owner approval**: agents edit any file without asking. A PR that changes a file in `scripts/sensitive-files.txt` merges only after the human reviews it and adds the label `owner-approved`. Agents never add that label.

Branch names and commit messages follow the `conventional-git` skill.

The change is done when it is in an open PR or on its spec branch, and no other branch holds a decision.
