# FitAlly

FitAlly is a personal workout tracker. You plan your own lifting Programs and log each Lifting Session. It is a web app that you install on your phone (a PWA). It works fully offline, and it syncs your data between your devices when you are online. One person uses it, on their own server.

AI agents (Claude Code) write most of the code. A human owns the decisions and checks the results. This file explains how the app is built and how we know that it works.

## How the app works

- **Local-first.** Each device keeps a full copy of your data and works without internet. The server only keeps a log of changes and handles sign-in. See [ADR 0001](docs/adr/0001-local-first-sync.md).
- **Words.** The app, the code and the issues use the terms in [GLOSSARY.md](GLOSSARY.md), for example Program, Workout Day and Prescription.
- **Stack.** SvelteKit with Svelte 5, Postgres with Drizzle, and Better Auth with Google sign-in for one allowed account.
- **Deploy.** Every push to `main` that passes all checks deploys to Dokploy. A PR with the label `deploy-staging` deploys to a separate staging app, to try it before the merge. Postgres is backed up every night, encrypted, to Cloudflare R2. One Docker image runs everywhere: build-time values are fixed into it, and server settings are read when the app starts. See [docs/deploy.md](docs/deploy.md).

| Folder            | What is in it                                                     |
| ----------------- | ----------------------------------------------------------------- |
| `src/routes/`     | The pages, and the server API in `src/routes/api/`                |
| `src/lib/`        | Components, navigation, sync and auth on the device               |
| `src/lib/server/` | Code that runs only on the server: auth and the database          |
| `drizzle/`        | Database migrations. They only add, never remove (see its README) |
| `scripts/`        | Start, setup, backup and restore scripts, and check scripts       |
| `e2e/`            | Playwright tests, and a fake Google for sign-in tests             |
| `docs/adr/`       | Decisions and the reasons for them                                |

## Run it

You need Node 24 and pnpm.

```sh
pnpm install
cp .env.example .env   # then fill in the values; each one is explained in the file
pnpm dev
```

### Upgrade Better Auth

Better Auth's tables in `src/lib/server/db/auth-schema.ts` are as its CLI made them for Drizzle and Postgres. Make them again only when you upgrade Better Auth, and keep the change additive (`drizzle/README.md`):

1. Write a throwaway config file that exports `auth = createAuth({...})` from `src/lib/server/auth/auth.ts`. Dummy values are fine.
2. Run `pnpm dlx auth@<version> generate --config <file> --output <file>`.
3. Copy the tables into `auth-schema.ts`.
4. Run `pnpm db:generate`.

## How we know it works

An agent can say "all tests pass" when they don't. It can also weaken a test until it passes. So we don't trust what the agent reports. We trust checks that run by themselves, and the human reviews only what no check covers.

### Checks that run by themselves

| Check                                   | When it runs                                                                         | What it catches                                                                                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type check (`pnpm check`)               | Each time the agent stops; CI                                                        | Type errors, wrong Svelte usage                                                                                                                    |
| Lint (`pnpm lint`)                      | CI                                                                                   | Formatting, common code mistakes, shell script mistakes, new comments (`CODING_STANDARDS.md`)                                                      |
| DESIGN.md lint (`pnpm lint:design`)     | Each time the agent edits `DESIGN.md`; CI                                            | Design tokens or components in `DESIGN.md` that break Google's DESIGN.md format, and unused tokens                                                 |
| Unit tests (`pnpm test:unit`)           | Each time the agent stops; CI                                                        | Server, database, auth and script bugs, and Scenarios (Vitest). Component Scenarios run in Chromium: install it first with `pnpm test:e2e:install` |
| Design review asked                     | Each time the agent stops                                                            | A UI change (`.svelte` or `.css` in `src/`) that the `design-review` skill has not passed yet                                                      |
| Migrations (`pnpm test:migrations`)     | CI                                                                                   | A schema change that no migration covers yet, or a migration that does not apply                                                                   |
| End-to-end tests (`pnpm test:e2e`)      | CI on Firefox; weekly on Chromium                                                    | Broken pages, navigation, sign-in, offline use (Playwright, phone-sized screen)                                                                    |
| Mutation testing (`pnpm test:mutation`) | The agent, once per ticket; CI, on each PR, only the changed files; weekly on `main` | Unit tests that run code but don't really check it (see below)                                                                                     |
| Tests kept (`pnpm test:kept`)           | CI, on each PR                                                                       | A change that deletes tests, removes assertions or skips tests                                                                                     |
| Starters frozen (`pnpm test:starters`)  | CI, on each PR                                                                       | A change that edits or removes a starter Exercise that has shipped                                                                                 |
| Owner approval                          | CI, on each PR                                                                       | A commit that changes a sensitive file (`scripts/sensitive-files.txt`) and that the owner has not approved                                         |

"CI" means: on every push to `main`, on every push to a PR that is ready for review, and once when a PR is marked ready. CI doesn't run on draft PRs, to save CI minutes. Tests kept and Owner approval run only on PRs. When a PR or a push changes only docs or agent files (`*.md`, `docs/`, `.agents/`, `.claude/`, `skills-lock.json`), CI skips the end-to-end tests (`scripts/ci-changed-code.sh`). "Weekly" means: every Monday at 03:00 UTC on `main` (`.github/workflows/weekly.yml`). On the first Monday of each month, the mutation run tests every bug again. On a PR, mutation testing tests only the changed files in `src/lib/server/`, `src/lib/sync/` and `src/lib/exercises/` (`scripts/ci-mutate-files.sh`), because a run on all files takes 70 to 150 minutes.

"Each time the agent stops" is a Claude Code hook (`.claude/settings.json`). When the agent wants to stop with uncommitted changes, the hook runs the type check and the unit tests. If they fail, the agent must keep working. A second hook (`scripts/design-review-check.sh`) checks if the UI changed since the last design review that passed. If it did, the agent must run the `design-review` skill first. This hook blocks only once in a row, so the agent can still stop to ask you a question.

Nothing deploys to production unless every CI check passes. A merge that changes only docs or agent files doesn't deploy. So if a deploy fails, a later docs-only push doesn't fix it: re-run the newest CI run on `main` that changed app code ([deploy.md](docs/deploy.md), step 4). A staging deploy does not wait for the checks: staging has its own database, and its data can be lost.

### What keeps the agent from going around the checks

The Claude Code settings (`.claude/settings.json`) apply to every agent session in this repo:

- **The human merges.** The agent can't run `gh pr merge` or push to `main`.
- **The checks stay as they are.** The agent can edit any file, but a PR that changes a sensitive file merges only after you approve it (see Owner approval below). Sensitive files are the files that set up the checks, the migrations, decisions (`GLOSSARY.md`, ADRs) and agent instructions; `scripts/sensitive-files.txt` lists them. Look at those diffs closely.
- **The human makes the migrations.** `drizzle/` is a sensitive file, so a migration merges only with your approval. While a PR is in progress, the tests build their database straight from `src/lib/server/db/schema.ts`, and only `pnpm test:migrations` fails. After you approve the schema, you make the migration as the last commit of the PR (`drizzle/README.md`).
- **Fewer tests is the human's call.** The agent can't use the `tests-reduced` label.
- **Commits don't credit an AI.** Claude Code adds no `Co-Authored-By` line to commits. CI fails a PR when one of its commits has an AI trailer anyway (`scripts/check-commit-trailers.sh`).

**Mutation testing** checks the tests themselves. The tool, Stryker, makes many small bugs in the code, one at a time. For example, it changes `>` to `>=` or deletes a line. Then it runs the unit tests. A good test suite fails for each bug. The mutation score is the percentage of bugs that the tests catch. The run fails when the score of the server and sync code is below the `break` value in `stryker.config.json`. To see which bugs the tests missed, run `pnpm test:mutation` and open `reports/mutation/mutation.html`.

Stryker runs in incremental mode. It keeps its last result in `reports/stryker-incremental.json` and tests again only the bugs in changed code or covered by changed tests. On a PR, CI doesn't use this file: it tests every bug in the changed files only, and Stryker's own `break` check is off. Instead, `scripts/ci-mutation-report.ts` fails the check only when there are 10 or more mutants (bugs that Stryker made) and their score is below the `break` value. With fewer than 10 mutants, one surviving bug can drop the score below the `break` value, so the check only warns. Bugs in other files that a change can affect, for example through a shared helper, are caught by the weekly and monthly runs. The weekly run on `main` (`.github/workflows/weekly.yml`) keeps this file between runs and starts from its last result. On the first Monday of each month it tests every bug again. Stryker can't see changes to other files, such as dependencies, configs or shared test helpers. After a big change to dependencies or configs, run `weekly.yml` by hand from the Actions tab and turn on the `force` input. Then it tests every bug again. To test every bug again on your machine, run `pnpm test:mutation --force`.

The `break` value is a ratchet. It starts just below the score we have, and goes up when tests get better. It never goes down. In December 2026 the score was 86%, and the `break` value is 85%. Many of the missed bugs are in sign-in code that only the end-to-end tests check, and Stryker can't see those tests.

**Owner approval** (`.github/workflows/owner-approval.yml`) sets the commit status `owner-approval` on each PR head. It fails when the PR changes a file that matches `scripts/sensitive-files.txt`. To approve, the owner reviews those files and adds the label `owner-approved`: that sets success on that commit, and the workflow removes the label. A new push is a new commit, so it needs a new approval. The workflow runs from `main`, so a change to the gate takes effect only after it merges. This is a guard against mistakes, not against a determined agent: agents use the owner's GitHub token, so they could set the status or the label another way. The Claude Code settings block the obvious ways. The real fix is a separate GitHub account for agents.

**Tests kept** compares each changed test file with `main`. A test file must not lose tests or assertions, and must not get more skipped tests. In a `.feature` file, the assertions of a Scenario are its Then steps and the And and But steps after them. A Scenario must not lose one of these. A Scenario that is renamed or removed loses all of them, so renaming a Scenario also needs the label. When a change removes tests on purpose, the owner adds the label `tests-reduced` to the PR. The Claude Code settings block the agent from using this label.

**Starters frozen** compares `src/lib/exercises/starters.shipped.jsonl` with `main`. The file has one line per shipped starter Exercise, and a unit test keeps it the same as `starters.ts`. Every line on `main` must stay as it is; new lines may be added at the end. Devices build starting records from their own copy of the app, so an edited or removed starter would show different data on different app versions ([ADR 0002](docs/adr/0002-starting-records.md)). To fix a shipped value, write a real change through the change log.

### What a human checks

The checks above can't tell if the code does the right thing. They can only tell if it does what the tests say. So the human checks these:

1. **The spec.** What to build, and what "done" means. Each feature starts as a GitHub issue of type Spec. This is where the human's time is worth the most.
2. **The test names.** In each PR, read the names of the new tests. Together, they must describe the behaviour in the spec. You don't need to read the code if the tests are right and the mutation score is good. The PR check "Mutation testing (changed files)" shows the score and the number of mutants for the changed files in its summary, with a table of the surviving bugs. Each surviving bug also shows as a warning on its line in the PR diff.
3. **The risky areas, line by line.** A bug here can lose data:
   - sync and conflict rules,
   - the database schema (`src/lib/server/db/schema.ts`), before you generate its migration,
   - sign-in and the allow-list,
   - backup and restore.
4. **The app itself.** Use the feature on your phone before you merge.

### What no check covers yet

- The mutation score covers only `src/lib/server/`, `src/lib/sync/` and `src/lib/exercises/`, without the generated `auth-schema.ts`. Navigation, the device-side auth cache and `scripts/start.js` are tested only end to end, and Stryker can't measure those tests.
- If an agent wants a test to pass, it can also special-case the code or hard-code a result. The tests-kept check can't see that. A review against the spec can.
- **GitHub doesn't block a merge when a check fails.** The repo is private on the free GitHub plan, so it can't require checks before a merge. A red PR can still be merged by hand. Merge only when every check is green. GitHub Pro can make the checks required.
- **The Claude Code rules match the tool, not the effect.** An agent could still change a guarded file with a shell command, for example `sed`, instead of the Edit tool. Each rule makes going around the checks a visible, deliberate act. It doesn't make it impossible.

## Credits

- The starter Exercises come from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (`dist/exercises.json`), in the public domain under the Unlicense. We take only facts from it: the movements and the Muscles they train. The names and Muscles are our own choice, and we added a few Exercises by hand.
- The Settings icon is Material Symbols ["settings"](https://fonts.google.com/icons?selected=Material+Symbols+Outlined:settings), Outlined, weight 400, 24px, under the Apache License 2.0.
