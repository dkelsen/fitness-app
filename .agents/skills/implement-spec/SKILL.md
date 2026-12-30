---
name: implement-spec
description: "Implement the result of /to-spec and /to-tickets in code."
disable-model-invocation: true
metadata:
  credits:
    - skill: implement-spec
      author: Matt Pocock
      license: MIT
      source: https://github.com/mattpocock/skills/blob/de544d8daf3a6da0c6e55fee8b0c136bef0b1b8e/skills/engineering/implement-spec/SKILL.md
---

You have been provided a spec. This spec should have tickets associated with it, describing how to implement the spec.

The issue tracker is GitHub: see `docs/agents/issue-tracker.md`.

The goal is the entire spec implemented on a single **integration branch**, with every ticket resolved the way the issue tracker closes work.

The tickets are not a list of steps. They are a **task graph** with blocking relationships between them. This means there is always a **frontier** of tickets which are ready to be grabbed.

Delegate all hands-on work, including debugging, to subagents, each started with a fresh context window.

Communication to and from subagents should be sparse. Communicate primarily through **context pointers**: to the spec, tickets, research notes, and previous commits. Don't duplicate information already available via pointers.

**Implementer subagents** should be run in the background where possible for maximum concurrency.

## Steps

1. Read the spec and tickets to understand the task graph.

2. (optional) Use an **exploration subagent** to conduct any exploration required by the tickets - relevant codebase files or external documentation. Ensure the exploration subagent can save files - it should save its markdown notes in a directory outside the repo, accessible by all future subagents. This lets **implementer subagents** focus on implementation rather than exploration.

3. Create the integration branch. Open a draft PR when you push its first commit (a branch with no commits ahead of main can't open one), marked as closing the spec and tickets.

4. Use a fresh **implementer subagent** for each ticket, each in its own worktree on its own branch. Each implementer subagent:
   - confirms its worktree is based on the integration branch before starting, and resets onto it if not;
   - loads the skill `atdd` to write the ticket's Scenario tests and show them failing in one commit (the **RED commit**), before any code;
   - then loads the skill `tdd` to make them pass;
   - reports the RED commit's SHA;
   - merges the integration branch tip into its own branch before reporting done

5. Once an **implementer subagent** completes, start two fresh reviewer subagents in parallel:
   - a **fidelity reviewer subagent**, with `.agents/skills/atdd/fidelity-review.md` as its brief;
   - a **module reviewer subagent**, with [module-review.md](module-review.md) as its brief.

   Send their findings to the implementer to fix. Pass a finding marked as a question for the human to the human. After any fix, run both reviews again, each with a fresh reviewer, until both verdicts are OK. Then merge the work to the integration branch with a **merger subagent**.

   A **re-review** (a review after a fix round) gets a smaller scope:
   - it reviews only `git diff <last reviewed SHA>..HEAD`, the fixes since the last review;
   - it gets a short excerpt of the issue, the rules and Scenarios that the last findings name, in place of the whole issue.

   After 3 review rounds with findings left, stop and ask the human.

6. If this changes the **frontier** of available tickets, kick off more **implementer subagents** to work on the new tickets. This allows for maximum concurrency.

7. Once all tickets are complete, load the skill `code-review` on the integration branch. Fix all issues raised by the code review in a single fresh **implementer subagent**. It then runs the full checks once (the `verify-work` skill). If the UI changed, load the skill `design-review` in the branch's worktree before you go on.

8. Rewrite the body of the draft PR (keep the closing references), comment the code review's reports on it and mark it ready for review.

9. Clean up each **implementer subagent's** worktree and branch, other than the integration branch. Run `git fetch`, then `git merge-base --is-ancestor <branch> <integration branch>` for the local and the remote branch. When both pass, remove the worktree first, with `git worktree remove` without `--force`, then delete the local and the remote branch. If a check fails or git refuses, keep the worktree and both branches, and report the branch.
