# Deploy FitAlly

Follow these steps once to put FitAlly on a server that runs Dokploy. `scripts/setup.sh` does most of the work. This document covers only the steps you do by hand.

Real values (domains, emails, keys) do not go in this file.

## 1. Get these things ready

The setup script cannot make them.

1. A Dokploy server, and a domain name that points to it. In the steps, `<your domain>` means this domain, for example `fitally.example.com`.
2. GitHub connected to Dokploy. In Dokploy, open "Settings", then "Git", and add a GitHub provider with access to `dkelsen/fitness-app`.
3. A Dokploy API key. In Dokploy, open "Settings", then "Profile". Under "API/CLI Keys", click "Generate New Key", and name it `fitally-github-actions`. Put the key in your password manager. Unlike the Cloudflare token, you keep this key after the setup. See [The Dokploy API key](#the-dokploy-api-key).
4. A Cloudflare API token with two permissions on your account: "Workers R2 Storage: Edit" and "Account API Tokens: Edit". Make it in the Cloudflare dashboard under "My Profile", then "API Tokens". You can delete it after the setup.
5. Your Cloudflare account ID. It is on the R2 overview page.
6. The Google OAuth client. See step 2.
7. These tools: `bash`, `curl`, `jq`, `openssl`, `age` and `gh`. On macOS, run `brew install jq age gh`. Then log in with `gh auth login`.

## 2. Create the Google OAuth client

Google has no public API for this, so you make it by hand.

1. Open https://console.cloud.google.com and sign in.
2. Create a project named `FitAlly`. Make sure that it is selected at the top of the page.
3. Open "Google Auth Platform" and click "Get started".
4. Fill in the consent screen:
   - App name: `FitAlly`.
   - User support email and contact information: your email.
   - Audience: "External".
   - Agree to the policy, then click "Create".
5. Open "Audience". Click "Publish app" and confirm. Google does not need to review it, because FitAlly asks only for your email and basic profile.
6. Open "Clients" and click "Create client". Set "Application type" to "Web application" and name it `FitAlly`.
7. Under "Authorized JavaScript origins", add `https://<your domain>`.
8. Under "Authorized redirect URIs", add `https://<your domain>/api/auth/callback/google`. It must match exactly, with no trailing slash.
9. Click "Create". Put the client ID and the client secret in your password manager. Google shows the secret only once.

If you change the domain later, change the two URLs too. Otherwise sign-in fails with `redirect_uri_mismatch`.

## 3. Run the setup script

From the root of the repository, on your own computer:

```sh
scripts/setup.sh --dry-run
scripts/setup.sh
```

The dry run shows each action and changes nothing. The real run asks for each value it needs. The comment at the top of `scripts/setup.sh` lists them, if you prefer to set them as environment variables.

You can run the script again at any time. It makes only what is missing.

## 4. Keep the backup key safe

The script makes the backup key pair in `~/fitally-backup.key` and prints a warning. Then:

1. Put `~/fitally-backup.key` in your password manager.
2. Keep one offline copy, for example on a USB drive.
3. Delete `~/fitally-backup.key` from your computer.

Do not put this key on the server, in Dokploy or in the repository. Without it, nobody can restore the backups.

## 5. Test the first backup

1. In Dokploy, open the `fitally-backup` application and go to the "Schedules" tab.
2. Run the schedule `nightly backup` once. In its logs, the last line must be `uploaded postgres/fitally-<date and time>.dump.age`.
3. In the Cloudflare dashboard, open the bucket `fitally-backups`. Make sure that the file is in the `postgres/` folder.

## 6. Test the deploy

1. Merge a pull request into `main`.
2. On GitHub, open the "Actions" tab. Make sure that the "Deploy to Dokploy" job passes.
3. Open `https://<your domain>/api/health`. Make sure that `version` is the short SHA of the latest commit on `main`.
4. Open `https://<your domain>` and sign in with your Google account.

## 7. Install the app on Android

FitAlly installs from the browser. Afterwards it opens in its own window, with no browser bar.

**Firefox:** open `https://<your domain>`, tap the menu (three dots), tap "Add app to Home screen", then "Add".

**Chrome:** open `https://<your domain>`, tap the menu (three dots), tap "Add to home screen", then "Install".

Open FitAlly from the home screen and make sure that there is no browser bar.

## 8. Restore a backup as a test

Do this once now, and again after a data loss. You need the backup key from your password manager, `rclone` and `ssh` on your computer, and SSH access to the Dokploy server.

1. In Dokploy, open the project `fitally`. Click "Create Service", then "Database". Choose PostgreSQL 18, name it `fitally-db-restore`, set the database and user to `fitally`, and use a new random password (`openssl rand -hex 32`). Click "Create", then "Deploy".
2. Run the script. Replace `<server>` with the SSH host of the Dokploy server:

   ```sh
   scripts/restore.sh --ssh <server> --key <path to fitally-backup.key>
   ```

   It loads the newest backup and lists the restored tables. `scripts/restore.sh --help` shows how to pick an older backup.

3. For a test, delete `fitally-db-restore` in Dokploy, and delete the key file from your computer.

### After a data loss

After step 2, switch the app to the restored database:

1. On the page of `fitally-db-restore`, copy the "Internal Connection URL".
2. In both `fitally` and `fitally-backup`, set `DATABASE_URL` to this URL and click "Save".
3. Click "Deploy" in `fitally`. Open the app, sign in and make sure that your data is there.
4. Click "Deploy" in `fitally-backup`, so that the next backup uses the restored database.

## After the setup

Only GitHub Actions deploys the app, after all checks pass on `main`. The backup service does not redeploy by itself: if a merge changes `scripts/backup.sh` or `backup.Dockerfile`, click "Deploy" on `fitally-backup` in Dokploy.

### The Dokploy API key

The setup script uses the key to make the services. Then it saves the key in GitHub as the Actions secret `DOKPLOY_API_KEY`. The deploy job uses this secret on each push to `main`. If you delete the key in Dokploy, the deploys stop.

- Keep the key in two places only: your password manager and the GitHub secret. Do not put it in `.env`, in a file or in the repository.
- The key acts as your Dokploy user. It can change every project on the server, not only FitAlly.
- To replace the key, generate a new key in Dokploy and run `scripts/setup.sh` again. The script puts the new key in GitHub. Then delete the old key in Dokploy. Do this if the key leaks, or if the deploy job fails because Dokploy refuses the key.
