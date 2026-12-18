# Testing and end-to-end tests

The unit tests run the real sync code, the real server and a real Postgres (PGlite, an in-process Postgres) in one process, with no network. The end-to-end tests (Playwright, in Chromium and Firefox) only check that the real app wires up what the unit tests cover. This ADR records how the tests are built and why, so that nobody "fixes" a choice that was deliberate. The checks that run the tests are in `README.md`, "How we know it works".

## Devices and one server in one process

`src/lib/testing/sync-world.ts` builds a "sync world" for the unit tests:

- Each Device is a real store on its own in-memory IndexedDB (fake-indexeddb).
- The server is the real `/api/sync` handler on PGlite, with a real Better Auth sign-in through the fake Google.
- The Devices reach the server through an injected `fetch`. There is no network.

PGlite takes a few hundred milliseconds to start. So a test file makes one world (in `beforeAll`) and makes new Devices in each test. For the same reason, `createTestDb` in `src/lib/server/db/pglite.ts` is called once per test file (`beforeAll`), not once per test.

## Tests that share a log or a database use their own names and ids

The change log of a sync world is shared by all tests of the file. So each test uses its own record ids and its own names, and no test counts every record. Examples: `phoneAndLaptop` in `src/lib/exercises/delete-two-devices.test.ts`, and `unique` in `edit-two-devices.test.ts` and `same-name-two-devices.test.ts` (same folder).

The end-to-end tests share one database, and the other browser runs at the same time. So each signed-in test uses names that only it writes, for example in `e2e/edit-exercise.e2e.ts` and `e2e/exercises-sync.e2e.ts`. Signed-out tests are isolated by their browser context: each test has only the Exercises of its own context. This applies to `e2e/exercise-delete.e2e.ts`, `exercise-row.e2e.ts`, `exercise-search.e2e.ts`, `exercises.e2e.ts`, `list-search.e2e.ts`, `material-audit.e2e.ts` and `sheet.e2e.ts`. `exercises.e2e.ts` also uses unique names per test.

## A test that resets or counts the log gets its own world

A test that changes the shared log, or counts its pages, makes its own world:

- `src/lib/sync/backup-restore.test.ts` takes the server back to a backup (the restore number). The server loses the later changes and gives new changes `seq`s that the Devices already saw. That changes the shared log, so the file has its own world.
- `src/lib/sync/catch-up.test.ts` tests large outboxes and large logs: sync goes in rounds and saves its progress after each round. Each `describe` has its own world, so the page counts do not depend on other tests.
- `src/lib/sync/change-log-id.test.ts` starts the server log again empty, with a new change log ID, as after a staging reset. With a fresh start allowed (staging), a Device drops its synced data, keeps its outbox and pulls from the start. Without it (production), sync stops with an error and nothing is deleted. Each world here resets its log, so each has its own.

Writing and syncing thousands of changes on fake-indexeddb takes seconds. So the large-log tests in `backup-restore.test.ts` and `catch-up.test.ts` get a 30-second timeout, `SLOW`.

## Dexie needs a global IndexedDB in Node

Dexie's live queries need a global IndexedDB, or they never run. Node has none; a browser always has one. So `src/lib/exercises/exercises.test.ts` and `src/lib/testing/sync-world.ts` set `Dexie.dependencies.indexedDB` and `Dexie.dependencies.IDBKeyRange`. Each Device in a sync world still gets its own IndexedDB.

## Order in tests must never depend on chance

- The outbox sends changes in change id order, which is random for two writes in the same millisecond. So the test in `src/lib/sync/safety-rules.test.ts` that checks what `sync` sends compares the sent changes in record id order: `first` sorts before `second`.
- In `src/lib/exercises/same-name.test.ts`, the ids `[A, B, C, D]` are in the reverse of the order in which the tests name them. So id order never decides the "(2)" rule.

## Our own fake timers, and only `Date` faked for auth sessions

`src/lib/testing/fake-timers.ts` gives timers that move only when the test says so. It is for code that takes its timers as an option, such as the sync triggers. We do not use Vitest's fake timers, because they replace the global timers, and fake-indexeddb and PGlite need the real ones.

The auth session lasts a year and renews when it is used, so the owner almost never signs in again. A browser test cannot wait a day. So `src/lib/server/auth/auth-session.test.ts` tests this on the server and moves the clock forward. Its `beforeEach` fakes only `Date` (`vi.useFakeTimers({ toFake: ['Date'] })`); timers and the database run as usual.

## PGlite test databases and the migration check

`src/lib/server/db/pglite.ts` is for tests only. No app code imports it, so PGlite and Drizzle Kit stay out of the server build. It has two functions:

- `createMigratedDb` makes a new, empty in-memory database with only the migrations in `drizzle/` applied, as production gets it. Use it to check the migrations.
- `createTestDb` makes a database with the full schema of `schema.ts`. It applies the migrations, then pushes what no migration has yet (a table that the Owner has not approved and made a migration for). It writes no files. Use it for all other tests.

Drizzle Kit's `pushSchema` wants a database without the relational schema, so `createTestDb` gives it a separate `drizzle(client)` without one.

The test "leave nothing of the schema for push to do" in `src/lib/server/db/migrations.test.ts` uses push as a preview. Push compares the whole schema (tables, columns, types, defaults, nullability, indexes and constraints) with a database that has only the migrations. What push would do is the migration that is still missing.

## Tests run the restore SQL from the restore script

`src/lib/testing/restore-number.ts` reads `RESTORE_NUMBER_SQL` from `scripts/restore.sh`: the SQL that the script runs after `pg_restore` to raise the restore number. So the tests run the same SQL on PGlite as a real restore.

## Each level tests one thing

- `src/routes/api/sync/sync-route.test.ts` tests only the route as the app wires it: settings from the environment, and one database for sign-in and the change log. The sync rules are tested in `src/lib/server/sync/`.
- `e2e/sync.e2e.ts` checks only that the real app starts sync. What each sync trigger does is tested in `src/lib/sync/auto-sync.test.ts`.
- `e2e/sync-status.e2e.ts` checks that the real app shows the sync status in Settings ("Account & sync"), the dot on Settings in the navigation bar, and the storage row. What each state shows is tested in `src/lib/sync/status.test.ts`.
- `e2e/exercises-sync.e2e.ts` checks that Exercises sync between two Devices (two browser contexts) signed in as the Owner. It took over this job from the Sync check page, which is gone.

## Mutation testing in CI

`README.md` explains mutation testing with Stryker, its incremental mode and the weekly full run. These facts are not there:

- Vitest reports where each test is. So a changed or weakened test re-runs the mutants that it covered.
- A PR restores its own latest result, else the latest result from `main`, else the newest result it can read (`ci.yml`, job `mutation`).
- The job saves its result even when the score is below `break` (the `actions/cache/save` step runs with `always()`), so the next run reuses it.
- `mutation-weekly.yml` saves its result with the cache key `stryker-main-<run id>`, and `ci.yml` restores it on the next PR. Run it by hand from the Actions tab after a big change to dependencies or configs: incremental mode cannot see those, so the results that it reuses can go stale.

## The fake Google

No test reaches the internet, and no test uses a real Google account.

- `pickGoogleAccount` in `e2e/fake-google/browser.ts` makes Google's sign-in page pick the account at once. The redirect to Google goes straight back to the app's callback, with a made-up code and the original `state`. Every other request to Google fails (`route.abort()`).
- Playwright tries the route handler registered last first. So `pickGoogleAccount` registers the catch-all `route.abort()` first.
- `OWNER_EMAIL` in `e2e/fake-google/browser.ts` is the account that the end-to-end server allows: `playwright.config.ts` sets `ALLOWED_EMAIL` to it.
- `signInOverHttp` in `e2e/fake-google/server.ts` signs in over plain HTTP, as a browser would, but without one. Its `handle` argument sends a request to the app: `fetch` for a running server, or `auth.handler` in Vitest. So the end-to-end setup and the unit tests use the same sign-in. It returns the callback's response: a redirect that, on success, sets the auth session cookie.

## Global setup of the end-to-end tests

`globalSetup` in `e2e/global-setup.ts` does three things:

1. It runs after the `webServer` in `playwright.config.ts` has built and started the main app, so the builds do not overlap.
2. It signs the owner in once, so the owner's user row exists before the tests run in parallel. Two first sign-ins at the same moment would both try to create the row, and one would fail.
3. It makes two extra production builds (no `E2E_BUILD`) with different versions, `VERSION_BUILDS`. They are for the test that a new build replaces an old one, and for the test that production has no test switches (`e2e/production-build.e2e.ts`).

The `webServer` builds the app with `APP_VERSION` and `APP_BUILD_DATE` from `playwright.config.ts`. The test "Settings shows the version and build date" in `e2e/pages.e2e.ts` expects those values.

## Firefox: remove the routes before a test goes offline

When a browser context has a route set, Playwright's Firefox sends navigations past the service worker, so an offline reload fails. So a test calls `context.unrouteAll()` before it goes offline. The fake Google's routes are not needed after the sign-in. This applies to `reloadOffline` in `e2e/auth-session-cache.e2e.ts`, and to these tests:

- "two Devices show the same Exercise after one was offline and both edited it" in `e2e/edit-exercise.e2e.ts`
- "the same name added on two Devices…" in `e2e/same-name.e2e.ts`
- "signed in and offline, Settings counts the changes waiting…" in `e2e/sync-status.e2e.ts`

## Service worker quirks in the end-to-end tests

- The test "a new build takes over on the next launch, without a prompt" in `e2e/pwa.e2e.ts` runs both builds on the same origin, one after the other, like a deploy. The open app keeps the old version, even across a reload (see ADR 0008, "The service worker"). The browser lets the new version take over a moment after the last window closes, not at once. So a launch right after the close can still get the old version, and the test launches again (`expect.poll`) until the new version shows.
- The service worker can answer an unknown route with the app shell. So the test "no email-and-password or sign-up route exists" in `e2e/sign-in.e2e.ts` checks what the page shows, not only the status.

## Wait until the Exercises are read

The actions of a row in an Exercise list appear only after the Exercises are read. So `addAndList` in `e2e/exercise-row.e2e.ts` waits for the row's "More actions" button before the test goes on.
