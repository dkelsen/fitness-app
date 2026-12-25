---
name: verify-work
description: Rules for running the checks and reporting the evidence. Use before you change code or tests, before a local end-to-end or mutation run, and before you report CI.
---

# Verify your work

Read `docs/agents/testing.md`, if it exists, for this project's test helpers, fakes, check commands and CI jobs. Before you write or change a test, call the Skill tool with `tdd`.

## Evidence

- Report the command you ran and its result, not only "tests pass".
- A new or changed unit test must fail before the fix. Show the failing run.
- A test that conflicts with the spec is a question for the human. Stop and report it, and keep the test as it is.
- Add tests and assertions freely. Only the human can allow a change that removes or skips tests.
- To reproduce a flaky test, run its one file a few times: `pnpm vitest --run <file> -t "<test name>"`. Prove a flake fix with at most 5 local runs or 2 CI runs.
- Look at a screenshot yourself before you report a visual bug. In the main session, read a small copy (`sips -Z 800 <image> --out <small image>`), or ask a subagent to describe the image.

## CI

- After you mark a PR ready, and after each later push, wait for the whole CI run to end (`gh run watch <run id> --exit-status`) before you report CI. Report CI as passed only when every job passed, mutation testing too.
- Kill the surviving mutants that matter with a test and push again. Name the ones you keep in the PR body.
