---
name: diagnose
description: Fix a bug test-first: prove it with a failing test, find the cause, then fix. Use for any bug or regression, when something is broken, to debug, or for a Bug issue.
---

# Diagnose

Prove the bug before you fix it: a failing test first, then the cause, then the fix. This is the **Prove-It** pattern. A test that goes **red** on the bug is the whole method: with it, the cause follows; without it, a fix is a guess.

Adapted from Matt Pocock's [`diagnosing-bugs`](https://github.com/mattpocock/skills/blob/f3fc5632f401156837ee3872f14fe33ccf1024ea/skills/engineering/diagnosing-bugs/SKILL.md) skill and the Prove-It pattern in Addy Osmani's [`test-driven-development`](https://github.com/addyosmani/agent-skills/blob/df50a6db5341ff9664ddf6b12715fef9ded5ebe0/skills/test-driven-development/SKILL.md) skill.

Read `GLOSSARY.md` and the ADRs in the area of the bug. Read `docs/agents/verify.md`.

Before the first commit, create the branch or worktree with the `git-workflow` skill. The work for one bug goes in one PR.

Redact every secret in the logs and data you collect or show (tokens, cookies, auth headers, passwords): write `<REDACTED>` in its place.

## 1. Prove it

Write a test that shows the user's exact symptom: the wrong value, the error text, the lost record.

- Put it at the lowest level that sees the symptom (the test-level guide in the `tdd` skill). A sync bug goes through `src/lib/testing/sync-world.ts`.
- When the bug breaks a business rule that has a Feature File, add a Scenario to that file with the `atdd` skill. A bug's Scenario is approved in the PR review: do not wait for approval, and name the Scenario in your report. Otherwise, write a plain test.
- For a bug that happens only sometimes, raise the rate: run the trigger 100 times, pin the clock with `src/lib/testing/fake-timers.ts`, and make the order of ids fixed (the rule on order in `docs/agents/verify.md`).

Done when you have one command that you ran, and its output shows the test red for the right reason: the symptom, not a setup error. It gives the same result on each run and takes seconds. Keep the output for your report.

Then cut the test down: remove inputs, steps and data one at a time, and run it again after each cut. Done when each part that is left is needed to make it red.

Commit the failing test alone (`test(<scope>): reproduce <bug> (#<issue>)`) and push it.

When you cannot make a test go red, stop. Report what you tried, and ask for what would reproduce it: a Device, a log, steps, data. Find the cause only after the test is red.

When no test can reach the real path of the bug (for example, the bug needs two callers but the seam has one), that is a finding. Report it, with the `codebase-design` words, as a seam to add.

## 2. Find the cause

1. Write 3 to 5 **hypotheses**, most likely first. Each one makes a prediction: "If X is the cause, then changing Y makes the test pass."
2. Probe one prediction at a time. Use the debugger, or logs with one unique tag (`[DEBUG-a4f2]`) so you can find and remove them all. For a slow path, measure first (`performance.now()`), then change.

Done when a probe confirms one prediction, and you can state the cause in one sentence.

## 3. Fix

1. Make the smallest change at the cause. Run the test from step 1: it goes green.
2. Remove every `[DEBUG-` log (`git grep -n "DEBUG-"`) and all throwaway code.
3. Run `pnpm check` and `pnpm test:unit`. Run `pnpm test:mutation` when verify.md says so.
4. Commit the fix as `fix(<scope>): <what> (#<issue>)`. State the cause in the commit message, so the next person learns it.

## 4. Review and open the PR

1. Push the commit.
2. Call the Skill tool with `code-review` since `origin/main`. Its fresh subagents review the work, so you do not review your own. Fix what it finds, then commit and push.
3. Open the PR with the `pr` skill. The PR closes the Bug issue and names each new Scenario for the Owner to approve.

Done when the PR is open. Report the PR, the failing run from step 1, the cause, and each new Scenario.
