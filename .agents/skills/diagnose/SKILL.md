---
name: diagnose
description: "Fix a bug test-first: prove it with a failing test, find the cause, then fix. Use for any bug or regression, when something is broken, to debug, or for a Bug issue."
metadata:
  credits:
    - skill: diagnosing-bugs
      author: Matt Pocock
      source: https://github.com/mattpocock/skills/blob/f3fc5632f401156837ee3872f14fe33ccf1024ea/skills/engineering/diagnosing-bugs/SKILL.md
    - skill: test-driven-development (Prove-It pattern)
      author: Addy Osmani
      source: https://github.com/addyosmani/agent-skills/blob/df50a6db5341ff9664ddf6b12715fef9ded5ebe0/skills/test-driven-development/SKILL.md
---

# Diagnose

Prove the bug before you fix it: a failing test first, then the cause, then the fix. This is the **Prove-It** pattern. A test that goes **red** on the bug is the whole method: with it, the cause follows; without it, a fix is a guess.

Redact every secret in the logs and data you collect or show (tokens, cookies, auth headers, passwords): write `<REDACTED>` in its place.

The main session orchestrates, as in `implement-spec`. One implementer subagent does the bug.

## Main session

1. Create the branch or worktree with the `git-workflow` skill. The work for one bug goes in one PR.
2. Start one fresh **implementer subagent** in that worktree, with the Bug issue and this file. It does the steps under "Implementer".
3. If the implementer reports a new Scenario, post it as a comment on the Bug issue. Stop and wait for the Owner's approval comment, then tell the implementer to go on.
4. When it reports the fix, start fresh reviewer subagents in parallel:
   - a **module reviewer**, with `.agents/skills/implement-spec/module-review.md` as its brief;
   - a **fidelity reviewer**, with `.agents/skills/atdd/fidelity-review.md` as its brief, only if the bug added a Scenario.

   Send their findings to the implementer to fix. Pass a finding marked as a question for the human to the human. After any fix, run the reviews again, each with a fresh reviewer, until each verdict is OK. Scope each re-review and stop after 3 rounds as `.agents/skills/implement-spec/SKILL.md` step 5 says.

5. Call the Skill tool with `code-review` since `origin/main`. Give its findings to a fresh implementer subagent to fix. It then runs the full checks once: `pnpm check`, `pnpm lint` and `pnpm test:unit`. If the UI changed, call the Skill tool with `design-review` in the branch's worktree before you go on.
6. Rewrite the PR body with the `pr` skill and mark the PR ready for review.

Done when the PR is ready and its CI run passed. Report the PR, the failing run, the cause, and each new Scenario.

## Implementer

Read `GLOSSARY.md` and the ADRs in the area of the bug. Call the Skill tool with `verify-work`. The main session runs the reviews; you prove, find and fix.

### 1. Prove it

Write a test that shows the user's exact symptom: the wrong value, the error text, the lost record.

- Put it at the lowest level that sees the symptom (the test-level guide in the `tdd` skill). A sync bug goes through `src/lib/testing/sync-world.ts`.
- When the bug breaks a business rule that has a Feature File, and no existing Scenario or lower-level test can show it, write a new Scenario with the `atdd` skill. Report the Scenario to the main session and stop. Go on only when the main session says the Owner approved it in the Bug issue. Do the four sections of `atdd`, and use the commit message below instead of the one in `atdd`.
- Otherwise, write a plain test, or use the existing Scenario, and go straight on.
- For a bug that happens only sometimes, raise the rate: run the trigger 100 times, pin the clock with `src/lib/testing/fake-timers.ts`, and make the order of ids fixed (the rule on order in the `tdd` skill).

Done when you have one command that you ran, and its output shows the test red for the right reason: the symptom, not a setup error. It gives the same result on each run and takes seconds. Keep the output for your report.

Then cut the test down: remove inputs, steps and data one at a time, and run it again after each cut. Done when each part that is left is needed to make it red.

Commit the failing test alone, as the **RED commit** (`test(<scope>): reproduce <bug> (#<issue>)`), and push it. Then open the draft PR with the `pr` skill; the PR closes the Bug issue.

When you cannot make a test go red, stop. Report what you tried, and ask for what would reproduce it: a Device, a log, steps, data. Find the cause only after the test is red.

When no test can reach the real path of the bug (for example, the bug needs two callers but the seam has one), that is a finding. Report it, with the `codebase-design` words, as a seam to add.

### 2. Find the cause

1. Write 3 to 5 **hypotheses**, most likely first. Each one makes a prediction: "If X is the cause, then changing Y makes the test pass."
2. Probe one prediction at a time. Use the debugger, or logs with one unique tag (`[DEBUG-a4f2]`) so you can find and remove them all. For a slow path, measure first (`performance.now()`), then change.

Done when a probe confirms one prediction, and you can state the cause in one sentence.

### 3. Fix

1. Make the smallest change at the cause. Run the test from step 1: it goes green.
2. Remove every `[DEBUG-` log (`git grep -n "DEBUG-"`) and all throwaway code.
3. Run `pnpm check` and the tests next to the code you changed.
4. Commit the fix as `fix(<scope>): <what> (#<issue>)`. State the cause in the commit message, so the next person learns it. Push it.

Done when the fix is pushed. Report the SHA of the commit with the failing test (the RED commit), the failing run, the cause, each new Scenario, and any seam to add.
