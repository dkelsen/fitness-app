# Testing

## Levels

| Level       | Tag          | Runs in                                               | Use it for                                                                            |
| ----------- | ------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Module      | `@domain`    | Vitest, one Device store on fake-indexeddb, no server | Rules inside one module: validation, numbering, search, counts                        |
| Integration | `@sync`      | Vitest, `src/lib/testing/sync-world.ts`               | Rules across Devices or the server: sync, conflicts, safety rules, backup and restore |
| Component   | `@component` | Vitest browser mode                                   | Logic in a Svelte component or page: sheet states, error text, each page's Back rules |
| End-to-end  | `@browser`   | Playwright on the production build, in `e2e/`         | Only behaviour that exists in a real browser or build, and one E2E test per spec      |

Before you write a component test, read [component-tests.md](component-tests.md).

## Real parts and fakes

- Test sync through `src/lib/testing/sync-world.ts`: real Devices, the real server and PGlite in one process. Do not mock them.
- A test that resets the log or counts its pages makes its own sync world.
- Pass timers from `src/lib/testing/fake-timers.ts` as an option. Don't use `vi.useFakeTimers()` for timers: PGlite and fake-indexeddb need the real ones. To fake only the date, use `vi.useFakeTimers({ toFake: ['Date'] })`.
- No test reaches the internet or a real Google account. Sign-in tests use the fake Google in `e2e/fake-google/`.

## Local runs

- The full checks are `pnpm check`, `pnpm lint` and `pnpm test:unit`. The stop check runs all but `pnpm lint` when tracked files have uncommitted changes, so run lint yourself.
- `pnpm test:e2e` needs Docker running. It starts Postgres 18 in a container (`scripts/e2e-db.ts`) and stops it at the end.
- Run end-to-end tests with `pnpm test:e2e`, not `playwright test`. The script gives the Postgres URL (`DATABASE_URL`) to Playwright, so the app server and the tests use the same database. Pass Playwright options after it, for example `pnpm test:e2e e2e/production-build.e2e.ts --project=firefox`.
- After a schema change, `pnpm test:migrations` fails until the human makes the migration as the last commit of the PR. Leave it to them (`drizzle/README.md`).

## CI

- CI runs the job "Mutation testing (changed files)" on each PR that is not a draft; the test jobs skip a draft too. Before any local Stryker run on a branch with a CI run, download CI's Stryker report and read it: `gh run download <run id> --pattern 'mutation-report-*' --dir reports/ci` gives `reports/ci/mutation-report-<shard>/mutation.json` for each shard.
- Run Stryker locally with `pnpm test:mutation:changed`. It mutates only the committed lines changed against the local `origin/main`, as CI does, so run `git fetch origin` and commit first. Leave the full `pnpm test:mutation` to the weekly run: it takes more than an hour.
- `Tests kept` fails when a change removes or skips tests ([checks.md](checks.md)).
