# AGENTS.md

## Verify your work

Read `README.md`, "How we know it works", for the checks and what they cover.

- Report evidence: the command you ran and its result, not only "tests pass".
- A test that conflicts with the spec is a question for the human. Stop and report it, and keep the test as it is.
- Add tests and assertions freely. When a change removes or skips tests, the `Tests kept` check fails, and only the human can allow it.
- A new or changed unit test must fail before the fix. Show the failing run.
- Run `pnpm test:mutation` after you change code in `src/lib/server/` or `src/lib/sync/`. Kill the surviving mutants that matter, or name them in the PR.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for `dkelsen/fitness-app` (via the `gh` CLI). See `docs/agents/issue-tracker.md`.
