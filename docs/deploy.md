# Deploy FitAlly

Follow these steps once to put FitAlly on a server that runs Dokploy. At the end, the app runs at your domain, each push to `main` that passes CI deploys it, and Postgres is backed up every night to Cloudflare R2, encrypted with age.

The work splits like this:

- **You** prepare the accounts and keys that have no API, or that the script needs to log in (step 1 and step 2).
- **`scripts/setup.sh`** runs on your own computer and makes everything else: the R2 bucket, the backup key, the Dokploy project, database, app and backup service, and the GitHub Actions secrets (step 3).
- **You** store the backup key and check that it all works (steps 4 to 6).

Real values (domains, emails, keys) never go in this file or anywhere in the repository.

## 1. Get these things ready

Collect these values in your password manager. The script asks for each of them in step 3. Several are shown only once.

| Value                     | Where to get it                                                                                                                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **FitAlly domain**        | The domain of the app, for example `fitally.example.com`. Point its DNS A record to the Dokploy server before you run the script, because Let's Encrypt needs it.                                      |
| **Dokploy URL**           | The HTTPS address of your Dokploy dashboard, for example `https://dokploy.example.com`. Give the dashboard a domain with HTTPS first; do not use `http://<ip>:3000`, because the API key goes over it. |
| **Dokploy API key**       | Dokploy: "Settings", "Profile", "API/CLI Keys", "Generate New Key". Name it `fitally-github-actions`. You keep this key after the setup; see [The Dokploy API key](#the-dokploy-api-key).              |
| **Cloudflare account ID** | Cloudflare dashboard, R2 overview page. Turn on R2 first; Cloudflare asks for a payment method even for the free tier.                                                                                 |
| **Cloudflare API token**  | Cloudflare: "My Profile", "API Tokens", "Create Custom Token", with "Workers R2 Storage: Edit" and "Account API Tokens: Edit" on your account. Used only during the setup; delete it afterwards.       |
| **Allowed email**         | The Google account that may sign in. Nobody else can.                                                                                                                                                  |
| **Google client ID**      | Step 2.                                                                                                                                                                                                |
| **Google client secret**  | Step 2.                                                                                                                                                                                                |

Also make sure that:

- **GitHub is connected to Dokploy.** Dokploy: "Settings", "Git", add a GitHub provider (a GitHub App) and install it on `dkelsen/fitness-app`, or on your fork. Keep only one provider, or set `DOKPLOY_GITHUB_ID` (see [If the script stops](#if-the-script-stops)).
- **You are an admin of the GitHub repository.** The script sets Actions secrets with `gh`. For a fork, `export GITHUB_REPO=<owner>/<repo>` before you run it.
- **These tools are installed:** `bash`, `curl`, `jq`, `openssl`, `age` and `gh`, logged in with `gh auth login`. Step 7 also needs `rclone` and SSH access to the server. On macOS: `brew install jq age gh rclone`.

## 2. Create the Google OAuth client

Google has no public API for this, so you make it by hand.

1. Open https://console.cloud.google.com and create a project named `FitAlly`.
2. Open "Google Auth Platform", click "Get started", and fill in the consent screen: app name `FitAlly`, your email as support and contact email, audience "External".
3. Open "Audience" and click "Publish app". Google does not need to review it, because FitAlly asks only for the email and basic profile.
4. Open "Clients", click "Create client", and choose "Web application". Add:
   - Authorized JavaScript origin: `https://<your domain>`
   - Authorized redirect URI: `https://<your domain>/api/auth/callback/google`. It must match exactly, with no trailing slash.
5. Click "Create", and save the client ID and secret as **Google client ID** and **Google client secret**. Google shows the secret only once.

## 3. Run the setup script

From the root of the repository:

```sh
scripts/setup.sh --dry-run   # prints each action; asks nothing, calls nothing, needs only jq
scripts/setup.sh
```

The script asks for each value in the terminal. Paste it and press Enter. Secrets are hidden while you type. It asks in this order:

| Prompt                                                                      | Value                     |
| --------------------------------------------------------------------------- | ------------------------- |
| `The domain of the app, for example fitally.example.com`                    | **FitAlly domain**        |
| `The URL of the Dokploy dashboard, for example https://dokploy.example.com` | **Dokploy URL**           |
| `Dokploy API key` (hidden)                                                  | **Dokploy API key**       |
| `Cloudflare account ID`                                                     | **Cloudflare account ID** |
| `Cloudflare API token` (hidden)                                             | **Cloudflare API token**  |
| `The email of the Google account that can sign in`                          | **Allowed email**         |
| `Google OAuth client ID`                                                    | **Google client ID**      |
| `Google OAuth client secret` (hidden)                                       | **Google client secret**  |

The last three come later in the run, and only when the Dokploy app does not have them yet. To skip the prompts, export the values as environment variables instead; the comment at the top of `scripts/setup.sh` lists the names.

In the dry run, values that you did not export show as placeholders such as `<FITALLY_DOMAIN>`.

After the domain prompt, the script prints the two Google URLs. Check that they match step 2. Partway through, it makes the backup key and prints a warning about it; step 4 covers that. The run ends with `Done.`

You paste no value anywhere else. The script puts them here:

| Value                                        | Ends up in                                                                                                                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| FitAlly domain, Allowed email, Google values | Environment of the Dokploy app `fitally` (`ORIGIN`, `ALLOWED_EMAIL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`). The script also generates `BETTER_AUTH_SECRET`.  |
| Dokploy URL, Dokploy API key                 | GitHub Actions secrets `DOKPLOY_URL` and `DOKPLOY_API_KEY`, plus `DOKPLOY_APPLICATION_ID` for the app to deploy.                                                   |
| Cloudflare account ID                        | Environment of the Dokploy service `fitally-backup` (`R2_ACCOUNT_ID`, next to `R2_BUCKET` and the age public key `AGE_RECIPIENT`).                                 |
| Cloudflare API token                         | Nowhere. The script uses it to make the bucket and a token scoped to that bucket, which goes to `fitally-backup` as `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`. |

The script also creates the Postgres database `fitally-db` and sets its URL as `DATABASE_URL` in both `fitally` and `fitally-backup`.

The only file it writes on your computer is the private backup key, `~/fitally-backup.key`. The nightly backup runs at 03:00 in your computer's time zone. For another zone, export `BACKUP_TIMEZONE` (an IANA name such as `Europe/Brussels`) before the first run; later, edit the schedule in Dokploy.

**Running it again** is safe, and it finishes a run that stopped halfway. It asks again for the first five values (so make a new Cloudflare token if you deleted it). Then it:

- makes what is missing, and redeploys an app if it changed something;
- sets the three GitHub secrets again;
- resets the source (`main` of the repository), the build type and auto-deploy (off) of both apps, if they were changed by hand;
- keeps the environment variables that Dokploy already has.

So a re-run does not fix a wrong value. Fix it in Dokploy instead; see [Fix a wrong value](#fix-a-wrong-value). For a wrong domain, see [Change the domain](#change-the-domain): a re-run with the new domain adds a second domain and keeps the old `ORIGIN`.

### If the script stops

| Message                                                                      | Fix                                                                                    |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `gh is not logged in`                                                        | `gh auth login`                                                                        |
| `<tool> is not installed`                                                    | Install it. `age-keygen` comes with `age`.                                             |
| `Dokploy has no GitHub provider`                                             | Connect GitHub in Dokploy (step 1).                                                    |
| `Dokploy has <n> GitHub providers. Set DOKPLOY_GITHUB_ID to the one to use.` | Delete the providers that you do not use in Dokploy, or export `DOKPLOY_GITHUB_ID`.    |
| `Cloudflare ... failed with HTTP 403`                                        | The Cloudflare token lacks one of the two permissions in step 1.                       |
| `curl: (22) The requested URL returned error: 401` (or 404, or no response)  | The Dokploy URL or API key is wrong. Use the `https://` dashboard URL, without a path. |

Then run the script again. Steps that already finished are skipped.

## 4. Keep the backup key safe

`~/fitally-backup.key` is the only key that can decrypt the backups.

1. Attach the file to an item in your password manager.
2. Keep one offline copy, for example on a USB drive.
3. Delete it from your computer when you finish step 7, which needs it.

Do not put this key on the server, in Dokploy or in the repository.

## 5. Check that it works

1. **The app.** In Dokploy, open the project `fitally`, app `fitally`, "Deployments". The first run of the script started a deploy; wait until it is done. Then open `https://<your domain>/api/health` (it returns `"status":"ok"`), and sign in at `https://<your domain>`.
2. **The backup.** In Dokploy, open `fitally-backup`. When its first deployment is done, open "Schedules" and run `nightly backup` once. The last line of its log must be `uploaded postgres/fitally-<date and time>.dump.age`, and the file must be in the R2 bucket `fitally-backups`, folder `postgres/`.
3. **The deploy from GitHub.** On GitHub, open "Actions", the newest "CI" run on `main`, and click "Re-run all jobs" (or merge any PR). Runs on `main` from before the setup failed at "Deploy to Dokploy", because the secrets were missing; that is expected. A run takes about 15 minutes, most of it the mutation tests. When "Deploy to Dokploy" passes, `/api/health` shows the short SHA of that commit as `version`.

## 6. Install the app on Android

FitAlly is a PWA. Open `https://<your domain>` and, from the browser menu, choose "Add app to Home screen" (Firefox) or "Add to home screen", then "Install" (Chrome). It then opens in its own window, with no browser bar.

## 7. Restore a backup as a test

Do this once now, and again after a data loss.

You need the backup key as a file, `rclone`, and SSH access to the server as a user that can run `docker` (the script runs `pg_restore` in the database container with `docker exec`). The script asks for three values; copy them from the environment of `fitally-backup` in Dokploy: `R2_ACCOUNT_ID` (prompt `Cloudflare account ID`), `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`.

1. In the Dokploy project `fitally`, create a PostgreSQL 18 database named `fitally-db-restore`, with database and user `fitally` and a new random password (`openssl rand -hex 32`). Nothing asks for this password again. Deploy it, and wait until it runs.
2. Run:

   ```sh
   scripts/restore.sh --ssh <ssh host of the server> --key <path to fitally-backup.key>
   ```

   It loads the newest backup and lists the restored tables. `scripts/restore.sh --help` shows how to pick an older backup.

   If it stops:

   | Message                                     | Fix                                                                                              |
   | ------------------------------------------- | ------------------------------------------------------------------------------------------------ |
   | `found 0 containers for fitally-db-restore` | The database is not deployed yet, or has another name. Deploy it, or pass `--service <name>`.    |
   | `the database in ... is not empty`          | Restore only into a new database. Delete it in Dokploy, make it again, and run the script again. |
   | `there are no backups in ...`               | No backup has run yet. Do step 5, item 2.                                                        |
   | `pg_restore stopped`                        | Follow the message: delete the database, make it again, and run the script again.                |

3. For a test, delete `fitally-db-restore` in Dokploy, and delete the key file.

### After a data loss

After step 2, switch to the restored database:

1. On the page of `fitally-db-restore`, copy the "Internal Connection URL".
2. In both `fitally` and `fitally-backup`, set `DATABASE_URL` to it in "Environment", and save.
3. Deploy `fitally`, sign in and check that your data is there.
4. Deploy `fitally-backup`, so that the next backup uses the restored database.

## Day to day

Only GitHub Actions deploys the app, after all checks pass on `main`. The backup service does not redeploy by itself: if a merge changes `scripts/backup.sh` or `backup.Dockerfile`, click "Deploy" on `fitally-backup` in Dokploy.

### Fix a wrong value

The script never overwrites a value that Dokploy has. Edit it in Dokploy instead: app `fitally` (or `fitally-backup`), "Environment", change the line, "Save", then "Deploy".

### Change the domain

Change it in four places, or sign-in fails with `redirect_uri_mismatch`:

1. The DNS record.
2. Dokploy, app `fitally`, "Domains".
3. Dokploy, app `fitally`, "Environment": `ORIGIN=https://<new domain>`. Save and deploy.
4. The Google OAuth client: the JavaScript origin and the redirect URI.

### The Dokploy API key

The deploy job reads the key from the GitHub secret `DOKPLOY_API_KEY`. If you delete the key in Dokploy, deploys stop.

- Keep it only in your password manager and in that secret. Not in `.env`, not in the repository.
- It acts as your Dokploy user, so it can change every project on the server, not only FitAlly.

To replace it (it leaked, or the deploy job fails because Dokploy refuses it):

1. Generate a new key in Dokploy and save it in your password manager.
2. Run `gh secret set DOKPLOY_API_KEY` in the repository and paste it.
3. Delete the old key in Dokploy.
