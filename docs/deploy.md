# Deploy FitAlly

Do this once to put FitAlly on a Dokploy server. You prepare some accounts and keys, then `scripts/setup.sh` makes everything else: the R2 backup bucket, the backup key, the Dokploy database, app and backup service, a staging copy of the app, the GitHub branch `staging`, and the GitHub environment `dokploy` with the secrets for the deploy jobs.

Staging is a second copy of the app at `staging.<your domain>`, on the same server. In Dokploy, it is the environment `staging` of the project `fitally`, with the app `fitally-staging` and the database `fitally-staging-db`. It has its own database, so you can try a branch with real workouts and no risk to your real data. It has no backups.

## 1. Collect these values

Put them in your password manager. The script asks for them in step 3.

| Value                           | Where to get it                                                                                       |
| ------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **FitAlly domain**              | For example `fitally.example.com`. See [DNS records](#dns-records) below.                             |
| **Dokploy URL**                 | The HTTPS address of the Dokploy dashboard, for example `https://dokploy.example.com`.                |
| **Dokploy API key**             | Dokploy: "Settings", "Profile", "API/CLI Keys", "Generate New Key". Keep it: the deploy job uses it.  |
| **Cloudflare account ID**       | Cloudflare, R2 overview page. Turn on R2 first (it asks for a payment method, even on the free tier). |
| **Cloudflare API token**        | See [The Cloudflare API token](#the-cloudflare-api-token) below.                                      |
| **Allowed email**               | The one Google account that can sign in.                                                              |
| **Google client ID and secret** | Step 2.                                                                                               |

### The Cloudflare API token

1. In the Cloudflare dashboard, open "Manage account", then "Account API tokens".
2. Click "Create token", then "Start from scratch".
3. Under "Permission policies", add two permissions. For both, choose the group "Account" and the scope "Entire account":
   - "Workers R2 Storage", access "Edit".
   - "Account API Tokens", access "Edit".
4. Create the token and copy it. Cloudflare shows it only once.

You can delete the token after the setup.

### DNS records

Before you run the script, point two DNS A records to the IP address of the Dokploy server:

- `<your domain>`, for example `fitally.example.com`.
- `staging.<your domain>`, for example `staging.fitally.example.com`.

Let's Encrypt can make the HTTPS certificate of a domain only when its record points to the server.

### Also

- In Dokploy, "Settings", "Git": add one GitHub provider and install it on `dkelsen/fitness-app`.
- Install `jq`, `age` and `gh` (`brew install jq age gh`), and run `gh auth login` with an account that is admin of the repository.

## 2. Create the Google OAuth client

1. At https://console.cloud.google.com, create a project `FitAlly`.
2. "Google Auth Platform", "Get started": app name `FitAlly`, your email, audience "External". Then "Audience", "Publish app".
3. "Clients", "Create client", "Web application", with:
   - JavaScript origins: `https://<your domain>` and `https://staging.<your domain>`
   - Redirect URIs: `https://<your domain>/api/auth/callback/google` and `https://staging.<your domain>/api/auth/callback/google`
4. Save the client ID and secret. Google shows the secret only once.

Staging uses the same client, the same allowed email, and the same client ID and secret as production. The script does not ask for them again. If you made the client before staging existed, open it in "Clients" and add only the staging origin and the staging redirect URI.

## 3. Run the setup script

From the root of the repository, on an up-to-date `main`:

```sh
scripts/setup.sh
```

It asks for each value from step 1 in the terminal: paste it and press Enter. Keys and secrets are hidden as you type. You do not paste them anywhere else: the script stores the Google values and the email in the Dokploy app, and the Dokploy URL and API key as secrets of the GitHub environment `dokploy`. A GitHub environment is a named set of secrets with a rule for who can use it. Only workflow runs on `main` can use this one. The script checks that rule before it stores the secrets.

It ends with `Done.` If it stops with an error, fix the cause and run it again. It skips what it already made.

## 4. Keep the backup key safe

The script wrote the private backup key to `~/fitally-backup.key`. It is the only way to read the backups. Put the file in your password manager, keep one offline copy, then delete it from your computer.

## 5. Check that it works

1. In Dokploy, wait until the first deploy of `fitally` is done. Open `https://<your domain>` and sign in.
2. In Dokploy, open the project `fitally`, the environment `staging`, and wait until the first deploy of `fitally-staging` is done. Open `https://staging.<your domain>/api/health`: it shows `"status":"ok"`. Then open `https://staging.<your domain>` and sign in.
3. In Dokploy, open `fitally-backup`, "Schedules", and run `nightly backup` once. Its last log line must be `uploaded postgres/fitally-<date and time>.dump.age`.
4. On GitHub, "Actions": re-run the newest CI run on `main` that changed app code. The "Deploy to Dokploy" job must pass. (Runs from before the setup failed there, because the secrets were missing.)

From now on, each push to `main` that changes app code and passes CI deploys the app. To install it on Android, open it in Chrome or Firefox and choose "Add to home screen".

To restore a backup, see [restore.md](restore.md).

## Backups

`fitally-backup` runs `scripts/backup.sh` every night. It dumps Postgres, encrypts the dump for an `age` public key, and uploads it to Cloudflare R2. R2 deletes backups after 30 days.

**Why our own backups.** Dokploy's built-in backups keep their encryption key on the server, so anyone who gets into the server could read them. Our server holds only the public key, so it cannot decrypt the backups, and the backups are off the server.

**Deploy `fitally-backup` by hand after it changes.** The backup service has no auto-deploy. After a merge that changes `backup.Dockerfile` or `scripts/backup.sh`, deploy `fitally-backup` in Dokploy.

## Deploy to staging

Staging runs what is on the branch `staging`. Dokploy deploys each push to that branch by itself, through its GitHub App. No GitHub secret is involved. A staging deploy does not wait for CI, because the PR runs every check on its own.

To deploy a PR:

1. Check out the PR's branch and push its commit to `staging`:

   ```sh
   git push --force origin HEAD:staging
   ```

2. Wait for the comment on the PR: "Deployed `<short SHA>` to `https://staging.<your domain>`".
3. After each new commit that you want to try, push to `staging` again.

The push replaces what was on staging. `--force` is normal here: `staging` is not a branch to work on, and nothing merges from it.

The workflow "Deploy to staging" only checks the result. It waits until `https://staging.<your domain>/api/health` shows the new short SHA. Then it comments on each open PR whose newest commit is the pushed commit. If there is no such PR, it passes without a comment. A newer push cancels the check of the older one.

If the check fails after 20 minutes, open `fitally-staging` in Dokploy and read its deploy log. If there is no new deploy, check that its branch is `staging` and that "Autodeploy" is on.

If nothing happens after a push, check these causes:

- **The commit message has `[skip ci]`** or a variant, such as `[ci skip]`. Dokploy and GitHub both skip that push. Add a commit without it and push again.
- **`staging` already has that commit.** Then the push sends no event. To deploy the same commit again, click "Deploy" in Dokploy.
- **The branch is older than this workflow.** Dokploy deploys it, but there is no check and no comment. Merge `main` into the branch first.

### What a branch can reach

The Dokploy API key can do everything in Dokploy, production too. It is a secret of the GitHub environment `dokploy`, and only workflow runs on `main` can use that environment. A changed workflow on another branch does not get the key. Two jobs use it: the production deploy in `ci.yml` and "Reset staging database".

A pushed branch can still reach these things:

- **The Dokploy server.** Code that someone pushes to `staging` is built and runs on the same server as production, before any review. Docker keeps the two apart, but it is not a perfect wall.
- **Staging's environment variables.** Code on staging can read them all. They include the staging database's password, the allowed email, and the **same Google client ID and secret as production**.
- **The staging data.** Code on staging can read, change and delete it.
- **The workflow's own GitHub token.** A branch can change its workflows, and that token can then write to this repository.

So give push access only to people that you trust with these things. Read code that you did not write before you push it to `staging`. A PR from a fork cannot push to `staging`.

After a merge, code on `main` can use the key. So a PR that changes a workflow or a deploy script needs the Owner's approving review ([checks.md](agents/checks.md#owner-approval)).

### Settings that only staging has

Staging gets some environment variables that production never gets. They turn on features for tests. The setup script sets them on the staging app only (`STAGING_ONLY_VARS` in `scripts/setup.sh`). If the staging app was made before a setting existed, run the setup script again: it adds the setting and deploys staging again. It does not change production.

- `SYNC_FRESH_START=1` lets the Devices start fresh after a [reset of the staging database](#reset-the-staging-database). The server's change log has an ID, the change log ID. A reset gives it a new one. When a Device sees the new change log ID, it deletes the data it synced with the old log, keeps its changes that wait to be sent, and pulls from the start. Without this setting, as on production, the Device stops syncing instead, Settings shows "Sync stopped because of an error", and the Device deletes nothing. The setting also makes `/api/health` report staging, and Settings then offers "Load sample training".

Never set these variables on production. If one is there by mistake, delete it in Dokploy (the `fitally` app, "Environment") and deploy again.

## Reset the staging database

On GitHub, open "Actions", then "Reset staging database", then "Run workflow". Keep the branch `main`: GitHub refuses the run on any other branch. The run takes a few minutes. Don't push to `staging` during a reset: the reset then finds another version and fails. The reset does this:

1. It empties the database `fitally-staging-db` with Dokploy's "rebuild". Dokploy stops and removes the database service, deletes its data volume (all the data), and starts the service again from the same settings. It does not make a new database: the database keeps its ID, address, user and password, so the staging app does not need new settings.
2. It deploys `fitally-staging` again, from the branch `staging`. When the app starts, it applies all the migrations to the empty database, so it makes the tables again.
3. It waits until Dokploy shows the new deploy as done and `https://staging.<your domain>/api/health` shows the same version as before the reset. The run fails if the deploy fails, or if staging does not answer with that version after 20 minutes. Then open the staging app in Dokploy and read its deploy log.

It acts only on staging. It gets the ID of the staging app. Before it changes anything, it checks that the app and its database are in the Dokploy environment `staging`, and that the app uses that database. If a check fails, it stops and changes nothing. These checks guard against mistakes. The environment `dokploy` keeps other branches away from the key (see [What a branch can reach](#what-a-branch-can-reach)).

Do a reset in these cases:

- You push another PR to staging that changes the database tables. Each branch's migrations stay in the database. So a branch can see tables it does not know, or the migration tool can skip a migration of the branch that is older than the last one it applied.
- You want a fresh start.

After a reset, the change log has a new change log ID, so each Device starts fresh on its next sync. It deletes the data that it synced before the reset, keeps the changes that it had not sent yet, and sends them to the empty log. This needs `SYNC_FRESH_START` (see [Settings that only staging has](#settings-that-only-staging-has)). After a reset, sign in on staging again. Workouts that you made on staging are gone from the server. If you run `scripts/setup.sh` after a reset, it changes nothing.

## Build the image yourself

The image gets its version from `git rev-parse` in the build, so the build folder needs `.git`. Dokploy keeps it, so `.dockerignore` must not exclude `.git`. When the folder has no `.git`, for example in a git worktree, pass the version yourself:

```sh
docker build --build-arg APP_VERSION=<short SHA> .
```
