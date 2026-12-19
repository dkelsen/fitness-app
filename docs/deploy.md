# Deploy FitAlly

Do this once to put FitAlly on a Dokploy server. You prepare some accounts and keys, then `scripts/setup.sh` makes everything else: the R2 backup bucket, the backup key, the Dokploy database, app and backup service, a staging copy of the app, and the GitHub Actions secrets for the deploy jobs.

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

From the root of the repository:

```sh
scripts/setup.sh
```

It asks for each value from step 1 in the terminal: paste it and press Enter. Keys and secrets are hidden as you type. You do not paste them anywhere else: the script stores the Google values and the email in the Dokploy app, and the Dokploy URL and API key as GitHub Actions secrets.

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

Staging runs one branch at a time. A staging deploy does not wait for CI, because the PR runs every check on its own. It deploys only the staging app: production deploys only from a push to `main`. But see [What a branch can reach](#what-a-branch-can-reach).

Do this once: make the label `deploy-staging` in the repository. On GitHub, open "Issues", "Labels", "New label", or run:

```sh
gh label create deploy-staging --repo dkelsen/fitness-app --description "Deploy this PR to staging"
```

To deploy a PR:

1. Add the label `deploy-staging` to the PR. The workflow "Deploy to staging" deploys the PR's branch.
2. Wait for the comment on the PR: "Deployed `<short SHA>` to `https://staging.<your domain>`". The deploy also shows in the PR as a deploy to the `staging` environment.
3. Each new push to the PR deploys it again, while the PR has the label.

If another PR has the label, the workflow takes it away from that PR and comments there: "Replaced on staging by #N". Remove the label yourself to stop the deploys on each push. Staging then keeps the last branch that was deployed.

Only a PR with the label deploys to staging. To try a branch that has no PR, open a draft PR for it and add the label. The branch must contain the file `.github/workflows/deploy-staging.yml`. If it is older than that file, merge `main` into it first.

If you push again to the branch while a deploy waits, the older run stops with success and the log line "superseded by `<newer short SHA>`". The run of the newer push deploys and comments. If the newer push starts no run, for example because its commit message has `[skip ci]`, the older run still skips its deploy as superseded. Then staging does not have the newest commit: push again, or remove the label and add it again.

A run can also wait while you add the label to another PR. When it starts, it asks GitHub for the labels that its PR has now. If its PR no longer has the label, it stops with success and the log line "no longer has the label". It does not deploy, and it does not take the label back from the other PR.

Dokploy's deploy call only puts the build in a queue, so the workflow waits until `https://staging.<your domain>/api/health` shows the new short SHA. The deploy fails when it does not show it after 20 minutes. Then open the staging app in Dokploy and read its deploy log.

The staging deploy and the reset below run one at a time. One more run can wait. When a third run starts, GitHub cancels the run that waits. So a waiting reset can be cancelled by a new deploy. If a reset shows as "cancelled", run it again.

### What a branch can reach

The staging workflows run the scripts and the workflow file of the branch that they deploy. They use the one Dokploy API key, the same key as the production deploy, and that key can do everything in Dokploy. Anyone who can push a branch to this repository can change those files, so anyone who can push a branch can reach production. This was already true with the production deploy job alone. PRs from forks never run the staging workflows: GitHub gives them no secrets.

The scripts check that they act only on staging. These checks guard against mistakes. They do not guard against a branch that changes them. So give push access only to people that you trust with production.

### Settings that only staging has

Staging gets some environment variables that production never gets. They turn on features for tests. The setup script sets them on the staging app only (`STAGING_ONLY_VARS` in `scripts/setup.sh`). If the staging app was made before a setting existed, run the setup script again: it adds the setting and deploys staging again. It does not change production.

- `SYNC_FRESH_START=1` lets the Devices start fresh after a [reset of the staging database](#reset-the-staging-database). The server's change log has an ID, the change log ID. A reset gives it a new one. When a Device sees the new change log ID, it deletes the data it synced with the old log, keeps its changes that wait to be sent, and pulls from the start. Without this setting, as on production, the Device stops syncing instead, Settings shows "Sync stopped because of an error", and the Device deletes nothing.

Never set these variables on production. If one is there by mistake, delete it in Dokploy (the `fitally` app, "Environment") and deploy again.

## Reset the staging database

On GitHub, open "Actions", then "Reset staging database", then "Run workflow". The run takes a few minutes. It does this:

1. It empties the database `fitally-staging-db` with Dokploy's "rebuild". Dokploy stops and removes the database service, deletes its data volume (all the data), and starts the service again from the same settings. It does not make a new database: the database keeps its ID, address, user and password, so the staging app does not need new settings.
2. It deploys `fitally-staging` again, on the same branch as before. When the app starts, it applies all the migrations to the empty database, so it makes the tables again.
3. It waits until Dokploy shows the new deploy as done and `https://staging.<your domain>/api/health` shows the same version as before the reset. The run fails if the deploy fails, or if staging does not answer with that version after 20 minutes. Then open the staging app in Dokploy and read its deploy log.

It acts only on staging. It gets the ID of the staging app. Before it changes anything, it checks that the app and its database are in the Dokploy environment `staging`, and that the app uses that database. If a check fails, it stops and changes nothing. These checks guard against mistakes, not against a branch that changes them (see [What a branch can reach](#what-a-branch-can-reach)).

Do a reset in these cases:

- You switch staging to another PR that changes the database tables. Each branch's migrations stay in the database. So a branch can see tables it does not know, or the migration tool can skip a migration of the branch that is older than the last one it applied.
- You want a fresh start.

After a reset, the change log has a new change log ID, so each Device starts fresh on its next sync. It deletes the data that it synced before the reset, keeps the changes that it had not sent yet, and sends them to the empty log. This needs `SYNC_FRESH_START` (see [Settings that only staging has](#settings-that-only-staging-has)). After a reset, sign in on staging again. Workouts that you made on staging are gone from the server. If you run `scripts/setup.sh` after a reset, it changes nothing.

## Build the image yourself

The image gets its version from `git rev-parse` in the build, so the build folder needs `.git`. Dokploy keeps it, so `.dockerignore` must not exclude `.git`. When the folder has no `.git`, for example in a git worktree, pass the version yourself:

```sh
docker build --build-arg APP_VERSION=<short SHA> .
```
