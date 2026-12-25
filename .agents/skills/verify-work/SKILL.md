---
name: verify-work
description: This repo's rules for writing tests, running the checks and reporting the evidence. Use before you change code or tests, before a local end-to-end or mutation run, and before you report CI.
---

# Verify your work

Before you write or change a test, call the Skill tool with `tdd`: it holds the general rules and the test levels. The section below adds the rules of this app.

## Write tests

- Test sync through `src/lib/testing/sync-world.ts`: real Devices, the real server and PGlite in one process. Do not mock them.
- A test that resets the log or counts its pages makes its own sync world.
- Pass timers from `src/lib/testing/fake-timers.ts` as an option. Don't use `vi.useFakeTimers()` for timers: PGlite and fake-indexeddb need the real ones. To fake only the date, use `vi.useFakeTimers({ toFake: ['Date'] })`.
- No test reaches the internet or a real Google account. Sign-in tests use the fake Google in `e2e/fake-google/`.

## Evidence

- Report the command you ran and its result, not only "tests pass".
- A new or changed unit test must fail before the fix. Show the failing run.
- A test that conflicts with the spec is a question for the human. Stop and report it, and keep the test as it is.
- Add tests and assertions freely. When a change removes or skips tests, the `Tests kept` check fails, and only the human can allow it.
- Look at a screenshot yourself before you report a visual bug. In the main session, read a small copy (`sips -Z 800 <image> --out <small image>`), or ask a subagent to describe the image.

## Local runs

- The Stop hook runs `pnpm check` and `pnpm test:unit` when tracked files have uncommitted changes. It doesn't run `pnpm lint`, so run that yourself in the full checks.
- `pnpm test:e2e` needs Docker running. It starts Postgres 18 in a container (`scripts/e2e-db.ts`) and stops it at the end.
- Run end-to-end tests with `pnpm test:e2e`, not `playwright test`. The script gives the Postgres URL (`DATABASE_URL`) to Playwright, so the app server and the tests use the same database. Pass Playwright options after it, for example `pnpm test:e2e e2e/production-build.e2e.ts --project=firefox`.
- To reproduce a flaky test, run its one file a few times: `pnpm vitest --run <file> -t "<test name>"`. Prove a flake fix with at most 5 local runs or 2 CI runs.
- After a schema change, `pnpm test:migrations` fails until the human makes the migration as the last commit of the PR. Leave it to them (`drizzle/README.md`).

## CI

- The test jobs skip a draft PR. After you mark the PR ready, and after each later push, wait for the whole CI run to end (`gh run watch <run id> --exit-status`) before you report CI. Report CI as passed only when every job passed, mutation testing too.
- CI runs the job "Mutation testing (changed files)" on each PR that is not a draft. Before any local Stryker run on a branch with a CI run, download CI's Stryker report and read it: `gh run download <run id> --pattern 'mutation-report-*' --dir reports/ci` gives `reports/ci/mutation-report-<shard>/mutation.json` for each shard. Kill the surviving mutants that matter with a test and push again. Name the ones you keep in the PR body.
- Run Stryker locally with `pnpm test:mutation:changed`. It mutates only the committed lines changed against the local `origin/main`, as CI does, so run `git fetch origin` and commit first. Leave the full `pnpm test:mutation` to the weekly run: it takes more than an hour.
