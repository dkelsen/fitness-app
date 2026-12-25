# Checks

Open this file when a check fails, or when you change a check. Find the check, read its failure, and take the allowed way through. Never weaken a check or a test to get past it.

## When checks run

- **Stop hooks** (`.claude/settings.json`) run when an agent stops.
- **CI** (`.github/workflows/ci.yml`) runs on each push to `main` and to a PR that is ready for review, and when a PR is marked ready. It skips draft PRs. Owner approval is the exception: it runs on drafts too.
- **Weekly** (`.github/workflows/weekly.yml`) runs full mutation testing and the Chromium end-to-end tests on `main`.
- When only docs or agent files changed, CI skips the end-to-end tests, and a merge does not deploy (`scripts/ci-changed-code.sh`).

`main` requires these checks: Quick checks; Type check, lint and unit tests; End-to-end tests / firefox; Mutation testing (changed files); No tests lost; `owner-approval`.

## When a check fails

| Check            | Run it locally                     | What to do                                                                                                                                                                                                            |
| ---------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type check       | `pnpm check`                       | Fix the type error.                                                                                                                                                                                                   |
| Lint             | `pnpm lint`                        | Run `pnpm format` for format errors. For a comment, see `CODING_STANDARDS.md`, "Comments". For app words in `material-behaviour`, move them to `DESIGN.md`. For a dependency patch, use config or an upgrade instead. |
| DESIGN.md lint   | `pnpm lint:design`                 | Fix the design token or component that it names.                                                                                                                                                                      |
| Unit tests       | `pnpm test:unit`                   | Fix the code. Component Scenarios need Chromium: `pnpm test:e2e:install`.                                                                                                                                             |
| Migrations       | `pnpm test:migrations`             | If the schema changed, this fails until the Owner makes the migration (`drizzle/README.md`). Leave it failing and tell the Owner.                                                                                     |
| End-to-end tests | `pnpm test:e2e --project=firefox`  | Read the `playwright-report-<browser>` artifact of the run.                                                                                                                                                           |
| Mutation testing | `pnpm test:mutation:changed`       | See [Mutation testing](#mutation-testing).                                                                                                                                                                            |
| Tests kept       | `pnpm test:kept`                   | See [Tests kept](#tests-kept).                                                                                                                                                                                        |
| Starters frozen  | `pnpm test:starters`               | See [Starters frozen](#starters-frozen).                                                                                                                                                                              |
| No AI trailers   | `scripts/check-commit-trailers.sh` | Reword the commit that it names, without the trailer.                                                                                                                                                                 |
| Owner approval   | `scripts/check-sensitive-files.sh` | See [Owner approval](#owner-approval).                                                                                                                                                                                |

Quick checks is one CI job. It runs No AI trailers and Starters frozen, finds out if app code changed, and lists the lines to mutate.

## Stop hooks

- `scripts/agent-stop-check.sh` runs the type check and the unit tests when tracked files have uncommitted changes. It does not run lint.
- `scripts/design-review-check.sh` blocks when this session changed a `.svelte` or `.css` file in `src/` and the branch's UI has no finished design review. Run the `design-review` skill. The hook blocks once in a row, so you can still stop to ask the Owner a question.

## Mutation testing

Stryker makes small bugs ("mutants") in the code, one at a time, and runs the Vitest tests. A mutant that no test catches "survives". The score is the percentage caught.

- **Scope:** the folders in `mutate` in `stryker.config.json`. Stryker does not run the end-to-end tests, so code that only they test scores low.
- **On a PR:** CI mutates only the added and changed lines. The check fails when the score is below the `break` value in `stryker.config.json`. When there are too few mutants for a reliable score, it only warns (`scripts/ci-mutation-report.ts`).
- **Read the result:** the summary of the job "Mutation testing (changed files)" has the score and the surviving mutants. Each one is also a warning on its line in the PR diff. For `main`, see the newest weekly run.
- **Way through:** add a test that catches the mutants that matter. Name the ones you keep in the PR body.
- **The `break` value only goes up.** Never lower it.
- **Old results:** Stryker reuses earlier results and can't see changes to dependencies, configs or shared test helpers. After a big change to these, run `weekly.yml` by hand with the `force` input.

## Tests kept

It compares each changed test file with `main`. No test file may be deleted or lose tests, and the change must not add skipped or `only` tests. In a `.feature` file, each Scenario and each Examples row is one test. A test that moves to another file with the same name is not lost. The check doesn't count assertions: a reviewer must see a removed `expect` or Then step.

**Way through:** put the test back. If the change removes it on purpose, give the reason in the PR body. Only the Owner can add the label `tests-reduced`.

## Starters frozen

Each line of `src/lib/exercises/starters.shipped.jsonl` on `main` must stay as it is, because each Device builds these records from its own copy of the app ([ADR 0002](../adr/0002-starting-records.md)).

**Way through:** add new starters as new lines. Fix a shipped value with a real change through the change log.

## Owner approval

A PR that changes a file in `scripts/sensitive-files.txt` fails the `owner-approval` status until the Owner reviews it and adds the label `owner-approved`. The workflow then approves that one commit and removes the label. A new push needs a new approval, so push your last commit before you ask.

The workflow runs from `main`: a change to it takes effect only after the merge.

**Way through:** tell the Owner which sensitive files changed and why. Never add the label or set the status.

## Deploys

A push to `main` deploys to production when app code changed and the Quick checks, the type check job and the Firefox end-to-end tests passed. A later docs-only push does not repair a failed deploy: re-run the newest CI run on `main` that changed app code. A staging deploy does not wait for the checks.
