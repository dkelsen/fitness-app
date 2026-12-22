# Verify your work

Read `docs/software-factory.md`, "What stops a bad change", for the checks and what they cover.

- `pnpm test:e2e` needs Docker running. It starts Postgres 18 in a container (`scripts/e2e-db.ts`) and stops it at the end.
- Run end-to-end tests with `pnpm test:e2e`, not `playwright test`. The script gives the Postgres URL (`DATABASE_URL`) to Playwright, so the app server and the tests use the same database. Pass Playwright options after it, for example `pnpm test:e2e e2e/production-build.e2e.ts --project=firefox`.
- Report evidence: the command you ran and its result, not only "tests pass".
- A test that conflicts with the spec is a question for the human. Stop and report it, and keep the test as it is.
- Add tests and assertions freely. When a change removes or skips tests, the `Tests kept` check fails, and only the human can allow it.
- A new or changed unit test must fail before the fix. Show the failing run.
- Do not run `pnpm test:mutation` locally. CI runs the job "Mutation testing (changed files)" on each PR that is not a draft. When it shows surviving mutants in your files, kill the ones that matter with a test and push again. Name the ones you keep in the PR body.

## Write tests

- Test sync through `src/lib/testing/sync-world.ts`: real Devices, the real server and PGlite in one process. Do not mock them.
- Choose the test level, and when to write an end-to-end test, with the test-level guide in the `tdd` skill.
- Tests that share a sync world or the end-to-end database use their own ids and names, and never count every record. A test that resets the log or counts its pages makes its own world.
- Order in a test never depends on chance, such as the random order of ids made in the same millisecond.
- Don't use `vi.useFakeTimers()` for timers: PGlite and fake-indexeddb need the real ones. Pass timers from `src/lib/testing/fake-timers.ts` as an option. To fake only the date, use `vi.useFakeTimers({ toFake: ['Date'] })`.
- No test reaches the internet or a real Google account. Sign-in tests use the fake Google in `e2e/fake-google/`.
