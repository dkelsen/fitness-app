# AGENTS.md

## Writing

These rules apply to replies, PR bodies, commit messages and docs.

- Write in plain English in the spirit of ASD-STE100 Simplified Technical English: short sentences, active voice, one word for one meaning. Define a technical term in a few words the first time you use it.
- Give only what I need to understand the problem and the answer. The first sentence is the answer or the result.
- Make longer text easy to scan: a list for three or more parallel points, numbered steps for a sequence, a table to compare, and a code block for anything to copy. Write short text as plain prose.
- Give error text, warnings and confirmations before a destructive action in full.

## Orchestrate

This section is for the main session. A subagent does its own task directly and doesn't hand work to other subagents.

The main session is the orchestrator. It plans the task, gives each piece of work to a subagent, passes feedback between subagents and the human, and checks the results. It makes a small change itself, about two lines that need no thought. A subagent does each change that needs reasoning. One subagent implements; a fresh subagent reviews.

Split each task into the smallest pieces that you can do and check alone, for example one bug or one fix. Give each piece to its own subagent, and keep each subagent's work within 150k tokens of context. When pieces change different files, run their subagents at the same time. Give each one its own worktree and its own `E2E_PORT`, then merge their branches into the one PR branch.

A subagent runs only the tests for its piece: the new test failing before the fix and passing after, and the tests next to the code it changed. After the merge, one subagent runs the full checks once.

## Keep context small

These rules apply to every session: the main session and subagents. Every tool result stays in your context, so keep there only what you need to decide.

- Main session: give a subagent any work that reads many files, long logs, CI output or web pages. Ask it for the result and the evidence, not the raw text.
- Filter command output before you read it. Select fields (`--json`, `--jq`), limit lines (`head`, `grep -m`) and cut long lines (`cut -c1-200`). Never print a whole log or a whole JSON list.
- Read only the part of a file you need (`offset` and `limit`, or `sed -n`). Don't print a whole config file to find one value.
- Wait for a long command with one blocking call, or with a background run that tells you when it ends, instead of a `sleep` loop. Write progress notes in one batch at each milestone.
- Subagent: keep your final report short. Give the result first, then the changes, the commands with their results, and open points. Keep to the word limit if you were given one.
- Main session: don't pass a subagent's report to the human in full. Give the result and what they need to decide.

## Verify your work

Before you change code or tests, load the skill `verify-work`. Subagents do this too.

## Push

Push each commit to its feature branch as soon as you make it, without asking. The human reviews the work in the PR. Never push to `main`.

Open the PR as a draft when you push the first commit of a branch that will merge into `main`, without asking. Ticket, research and prototype branches get no PR. Mark it ready for review when the work is done and checked, also without asking. Don't wait for the human's approval. The human gives it during the review.

Put all work for one issue in one PR. Don't open a stack of small PRs.

## Reuse before building

Before UI work, prototype or real, list for each part of the UI the existing component and page that it copies. Give a written reason for each new part or new value.

## App rules

Record an exception to Material 3 behaviour (an App rule) in `DESIGN.md`. Never write it in `.agents/skills/material-behaviour/`.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for `dkelsen/fitness-app` (via the `gh` CLI). See `docs/agents/issue-tracker.md`.

### ADRs

Before you create or change an ADR in `docs/adr/`, read `docs/adr/README.md`.
