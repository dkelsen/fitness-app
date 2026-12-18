# CI, deploy and ops scripts

CI on GitHub Actions runs every check, and only a push to `main` that passes them deploys production to Dokploy. Staging deploys, the staging reset, backups and restores run through our own shell scripts that call the Dokploy, Cloudflare and GitHub APIs. `README.md` ("How we know it works"), `docs/deploy.md` and `docs/restore.md` explain how to use them. This ADR records the decisions inside them that those docs do not give, and why.

## CI secrets come from the setup script

`scripts/setup.sh` (`setup_github_secrets`) sets the GitHub Actions secrets that the deploy jobs use: `DOKPLOY_URL`, `DOKPLOY_API_KEY` and `DOKPLOY_APPLICATION_ID` for the production deploy in `ci.yml`, and `DOKPLOY_STAGING_APPLICATION_ID` for the staging workflows. It sets every secret again on each run. Setting a secret again with the same value changes nothing, and a new API key or application ID then reaches GitHub too.

## CI runs: never cancel `main`, check the PR's own commits

- A new push to a PR cancels the PR's older CI run. Runs on `main` are never cancelled. In `.github/workflows/ci.yml` the `concurrency` group is the PR number, or the commit SHA on `main`.
- The job `commits` checks out the PR's head commit (`ref: github.event.pull_request.head.sha`), not GitHub's merge commit, so it reads the PR's own commits.

## No AI trailers in commits

The conventional-git skill forbids AI attribution in commits: a `Co-authored-by` trailer for Claude or any `anthropic.com` address, or the "Generated with [Claude Code]" line. Claude Code adds them unless `.claude/settings.json` turns them off. A squash merge copies the trailers of every commit onto `main`, so CI catches them while the PR is open (job `commits`, `scripts/check-commit-trailers.sh`). Only the commits since the merge base count, so old commits on `main` never fail a PR.

## Tests kept

`scripts/check-tests-kept.sh` looks at every test file (`*.test.ts`, `*.spec.ts`, `*.e2e.ts`) that a change deletes, renames or edits. It fails when a file:

- is deleted,
- has fewer tests (`it`, `test`),
- has fewer assertions (`expect`), or
- has more skipped tests (`.skip`, `.todo`, `.fixme`).

Moving assertions into a helper also counts as fewer. The check is its own workflow, `.github/workflows/tests-kept.yml`, so that adding or removing the label `tests-reduced` re-runs only this check.

## The staging deploy workflow

`.github/workflows/deploy-staging.yml` runs only for a PR with the label `deploy-staging`. It has no manual run.

- The PR author chooses the branch name. So the name goes into the step through `env.BRANCH`, never into the script text, and `scripts/deploy-staging.sh` checks it.
- `env.SHA` is the PR's head SHA, not `github.sha`. `github.sha` is GitHub's merge commit, but Dokploy builds the head of the branch.
- The job has the permission `issues: write`, because labels and comments on PRs go through the Issues API.

## The staging deploy script

`scripts/deploy-staging.sh` deploys the branch of a PR to the staging app and waits until it runs.

- **Inputs.** `DOKPLOY_STAGING_APPLICATION_ID` is the staging app, never the production app. `GITHUB_REPOSITORY` is for `gh`, which needs `GH_TOKEN`. `POLL_INTERVAL` and `POLL_ATTEMPTS` set the health checks. If `GITHUB_OUTPUT` is set, the script writes `url=<staging URL>` to it. The script runs in a checkout of the repository, because `git ls-remote origin` reads the branch.
- **Branch name.** Before the name reaches Dokploy, the script allows only what Dokploy allows (`^[a-zA-Z0-9._\-/#]+$`), and no leading dash. Dokploy's `application.update` does not check the name.
- **Label check.** The script asks GitHub for the PR's labels as they are now. If the PR lost the label while the run waited, another PR has staging, and this run must not take the label back from it: the run stops with success. A failed `gh` call fails the run; it does not count as "no label".
- **Superseded.** `superseded` stops the run with success when the branch has a newer commit than `SHA`. The newer commit's own run deploys it (a push to a labelled PR starts one), and Dokploy builds the last commit of the branch anyway.
- **One branch on staging.** The script removes the label from the PR that had staging before (`gh pr list … --label`, then `gh pr edit --remove-label`), so that its next push does not deploy over this one.

## Wait for `/api/health`, not for the Dokploy call

Dokploy's `application.deploy` only puts the build in a queue. So the staging scripts check the app's `/api/health` until it answers as they expect (`scripts/lib/health.sh`). The deploy script waits until the version is the new short SHA; the `Dockerfile` makes the version with `git rev-parse --short=7 HEAD`.

- `health_version` prints the version, or nothing. While a new container starts, the app can answer with an error page or not at all, so a bad answer is not an error.
- `poll` runs a check every `POLL_INTERVAL` seconds, at most `POLL_ATTEMPTS` times. The defaults, 10 seconds and 120 times, give 20 minutes. That is within the 30-minute timeout of the staging workflows.

## The shared Dokploy library

`scripts/lib/dokploy.sh` is shared by `setup.sh`, `deploy-staging.sh` and `reset-staging-db.sh`. It holds the Dokploy names, the input checks and the Dokploy API calls; `setup.sh` adds its dry run around the calls.

- A script that sources it must define `die MESSAGE`.
- `dokploy_get` and `dokploy_post` put the API key in a header file, never on the command line.
- `STAGING_SUBDOMAIN` in `scripts/lib/names.sh` is a DNS name: the staging app is at `<STAGING_SUBDOMAIN>.<domain>`. It is separate from the Dokploy environment name `STAGING_ENV`, so each can change alone. The Google OAuth client and `docs/deploy.md` use the subdomain too.

## Resetting the staging database

`scripts/reset-staging-db.sh` uses Dokploy's `postgres.rebuild`. These facts are not in `docs/deploy.md`:

- **Staging is not production.** Production is the project's default environment, and Dokploy does not let another environment have the name "production" (`environment.create`). So the script checks that the app's environment is `STAGING_ENV` and is not the default.
- **Only the database the app uses.** The staging app's internal database host is the database's `appName` (`postgresql://<user>:<password>@<appName>:5432/<db>`). The script compares that host with the database it will empty.
- **Wait for a new deploy.** Dokploy's `deployment.all` lists an app's deploys, newest first, with the status `running`, `done`, `error` or `cancelled`. A deploy is listed only when its build starts, so until then the newest deploy is the one from before the reset. `staging_ready` waits for a deploy newer than that one with the status `done`. Then it waits until `/api/health` shows the version from before the reset, which shows that the branch did not change. If staging did not answer before the reset, any version counts.
- **Source.** This is from Dokploy v0.31.11: `apps/dokploy/server/api/routers/postgres.ts` (`rebuild`), `packages/server/src/utils/databases/rebuild.ts`, `packages/server/src/services/deployment.ts` and `db/schema/deployment.ts`.

## Backups: our own, encrypted, off the server

`scripts/backup.sh` runs every night. It dumps Postgres, encrypts the dump for an `age` public key, and uploads it to a Cloudflare R2 bucket in the EU jurisdiction. An R2 lifecycle rule deletes backups after 30 days.

- **Not Dokploy's backups.** Dokploy's built-in backups keep their encryption key on the server, so anyone who gets into the server could read them. Our server holds only the public key, so it cannot decrypt the backups.
- **No partial backup.** The custom `pg_dump` format is already compressed. The script encrypts into a file first and uploads after, so a failed dump never leaves a partial backup in the bucket.
- **The backup image.** `backup.Dockerfile` makes a service that idles; a Dokploy schedule runs `backup` in it every night. It holds only the `age` public key, never the private key.
- **`postgres:18`.** `pg_dump` must be the same major version as the Postgres server, or newer. Dokploy creates Postgres 18 by default.
- **Deploy it by hand.** The backup service has no auto-deploy. After a merge that changes `backup.Dockerfile` or `scripts/backup.sh`, deploy `fitally-backup` by hand in Dokploy.

## Restore

- `r2` in `scripts/restore.sh` gives `rclone` the R2 credentials in its environment, not in its arguments.
- The backup names hold the UTC time, so the last name in sort order is the newest backup (step 3).

## The setup script

- **Lifecycle rule.** Cloudflare's lifecycle `PUT` replaces all rules, so `setup_bucket` keeps the rules that are there.
- **R2 token.** Cloudflare shows a token secret only once. So `setup_backup_service` makes a new token only if the backup service has none.
- **Staging after production.** `main` sets up staging after production, so staging can copy production's sign-in settings.
- **Staging-only settings.** `STAGING_ONLY_VARS` lists the settings that only staging gets, never production, because they turn on test features (see `docs/deploy.md`, "Settings that only staging has"). When you add one there, also add it to `stagingOnly` in `scripts/setup.test.ts`.

## Each window shows the version it runs

`src/routes/+layout.svelte` puts the version in `<meta name="version">`. After a deploy, a window can run an older version than the server, and this tag shows which build the window runs.
