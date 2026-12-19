# AGENTS.md

## Writing

These rules apply to replies, PR bodies, commit messages and docs.

- Write in plain English in the spirit of ASD-STE100 Simplified Technical English: short sentences, active voice, one word for one meaning. Define a technical term in a few words the first time you use it.
- Give only what I need to understand the problem and the answer. The first sentence is the answer or the result.
- Make longer text easy to scan: a list for three or more parallel points, numbered steps for a sequence, a table to compare, and a code block for anything to copy. Write short text as plain prose.
- Give error text, warnings and confirmations before a destructive action in full.

## Orchestrate

The main session is the orchestrator. It plans the task, gives each piece of work to a subagent, passes feedback between subagents and the human, and checks the results. It makes a small change itself, about two lines that need no thought. A subagent does each change that needs reasoning. One subagent implements; a fresh subagent reviews.

## Verify your work

Before you change code or tests, read `docs/agents/verify.md`.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for `dkelsen/fitness-app` (via the `gh` CLI). See `docs/agents/issue-tracker.md`.

### ADRs

Before you create or change an ADR in `docs/adr/`, read `docs/adr/README.md`.
