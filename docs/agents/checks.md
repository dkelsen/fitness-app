# Checks

Open this file when a check fails, or when you change a check. Find the check, read its failure, and take the allowed way through. Never weaken a check or a test to get past it.

## When checks run

- **Stop checks** (started by `.pi/extensions/`) run when an agent stops.
- **CI** (`.github/workflows/ci.yml`) runs on each push to `main` and to a PR that is ready for review, and when a PR is marked ready. It skips draft PRs.
- **Tests kept** (`.github/workflows/tests-kept.yml`) runs on every PR, also on a draft. A skipped job counts as passed on GitHub, so a skip on a draft could let another PR with the same commit merge. It runs the scripts from `main`, so a change to them takes effect after the merge.
- **Weekly** (`.github/workflows/weekly.yml`) runs mutation testing and the Chromium end-to-end tests on `main`. PRs don't run mutation tests.
- When only docs or agent files changed, CI skips the end-to-end tests, and a merge does not deploy (`scripts/ci-changed-code.sh`).

The ruleset for `main` must require these checks: Quick checks; Type check, lint and unit tests; End-to-end tests / firefox; No tests lost.

## When a check fails

| Check            | Run it locally                    | What to do                                                                                                                                                                                                            |
| ---------------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type check       | `pnpm check`                      | Fix the type error.                                                                                                                                                                                                   |
| Lint             | `pnpm lint`                       | Run `pnpm format` for format errors. For a comment, see `CODING_STANDARDS.md`, "Comments". For app words in `material-behaviour`, move them to `DESIGN.md`. For a dependency patch, use config or an upgrade instead. |
| DESIGN.md lint   | `pnpm lint:design`                | Fix the design token or component that it names.                                                                                                                                                                      |
| Unit tests       | `pnpm test:unit`                  | Fix the code. Component Scenarios need Chromium: `pnpm test:e2e:install`.                                                                                                                                             |
| Migrations       | `pnpm test:migrations`            | If the schema changed, this fails until the Owner makes the migration (`drizzle/README.md`). Leave it failing and tell the Owner.                                                                                     |
| End-to-end tests | `pnpm test:e2e --project=firefox` | Read the `playwright-report-<browser>` artifact of the run.                                                                                                                                                           |
| Mutation testing | `pnpm test:mutation:changed`      | See [Mutation testing](#mutation-testing).                                                                                                                                                                            |
| Tests kept       | `pnpm test:kept`                  | See [Tests kept](#tests-kept).                                                                                                                                                                                        |
| Starters frozen  | `pnpm test:starters`              | See [Starters frozen](#starters-frozen).                                                                                                                                                                              |
| Owner approval   | None: it is a GitHub review       | See [Owner approval](#owner-approval).                                                                                                                                                                                |

Quick checks is one CI job. It runs Starters frozen and finds out if app code changed.

## Stop checks

- `scripts/agent-stop-check.sh` runs the type check and the unit tests when tracked files have uncommitted changes. It does not run lint.
- `scripts/design-review-check.sh` blocks when this session changed a `.svelte` or `.css` file in `src/` and the branch's UI has no finished design review. Run the `design-review` skill. The check blocks once in a row, so you can still stop to ask the Owner a question.

## Mutation testing

Stryker makes small bugs ("mutants") in the code, one at a time, and runs the Vitest tests. A mutant that no test catches "survives". The score is the percentage caught.

- **Scope:** the folders in `mutate` in `stryker.config.json`. Stryker runs only the tests that run in Node (`vitest.mutation.config.ts`), because it does not support Vitest browser mode. Code that only component or end-to-end tests cover scores low.
- **When:** once a week on `main`, as a health check. It blocks no PR. The first run of each month tests every mutant again; the other runs reuse old results for code and tests that did not change.
- **Parts:** the weekly run splits the files into 12 parts (`scripts/ci-mutation-plan.ts`). A file stays in its part until the next full run, because each part saves its own results. A part that takes too long stops and saves its results, and the next run continues from there. `weekly-keep-cache.yml` reads the saved results in the middle of the week, because GitHub deletes a cache that nothing reads for 7 days.
- **Read the result:** the job "Mutation testing (result)" has the score and the number of missed mutants for each file. Each `mutation-report-<part>` artifact of the run has the mutants.
- **When it fails:** the score is below the `break` value in `stryker.config.json`, or a part has no complete report. The run then opens the issue "Weekly mutation testing needs attention", or updates it. The next good run closes it.
- **Way through:** add tests that catch the mutants that matter. If a part has no complete report, run `weekly.yml` again.
- **On request:** `pnpm test:mutation:changed` mutates only the lines that your branch changed.
- **The `break` value only goes up.** Never lower it.
- **Old results:** Stryker can't see changes to dependencies, configs or shared test helpers. After a big change to these, run `weekly.yml` by hand with the `force` input. It tests every mutant again. If a full run stops at the time limit, start a new run without `force`: "Re-run failed jobs" starts from zero.

## Tests kept

It compares each changed test file with `main`, also when the PR merges into another branch. No test file may be deleted or lose tests, and the change must not add skipped or `only` tests. In a `.feature` file, each Scenario and each Examples row is one test. A test that moves to another file with the same name is not lost. A reviewer must look for what the check doesn't find:

- a removed `expect` or Then step,
- a test replaced by a different new test in the same file,
- a skip that moves to another file.

**Way through:** put the test back. If the change removes it on purpose, give the reason in the PR body. The check then passes only when the Owner approves the newest commit of the PR in GitHub. A new push needs a new approval. The bot account must open such a PR, because an author can't approve their own PR.

When the Owner's review changes, `.github/workflows/tests-kept-review.yml` runs the check again. If the check still shows an old result, re-run "Tests kept" by hand.

## Starters frozen

Each line of `src/lib/exercises/starters.shipped.jsonl` on `main` must stay as it is, because each Device builds these records from its own copy of the app ([ADR 0002](../adr/0002-starting-records.md)).

**Way through:** add new starters as new lines. Fix a shipped value with a real change through the change log.

## Owner approval

Sensitive files are the paths in `.github/CODEOWNERS`. A PR that changes one needs the Owner's approving review in GitHub (a code-owner review). A new push needs a new approval, so push your last commit before you ask.

GitHub reads CODEOWNERS from `main`, so a PR can't remove its own review. The file alone blocks nothing. The gate also needs these settings, which the Owner makes in GitHub:

- The ruleset for `main` requires review from code owners and dismisses old approvals on a new push.
- Agents use their own GitHub account, because an author can't approve their own PR.

GitHub doesn't stop an agent from merging a PR that changes no sensitive file. Agents still never merge: only the Owner does ([git.md](git.md)).

**Way through:** tell the Owner which sensitive files changed and why. Never approve the PR yourself.

## Deploys

A push to `main` deploys to production when app code changed and the Quick checks, the type check job and the Firefox end-to-end tests passed. A later docs-only push does not repair a failed deploy: re-run the newest CI run on `main` that changed app code. A staging deploy does not wait for the checks.
