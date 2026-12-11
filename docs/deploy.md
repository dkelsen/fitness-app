# Deploy FitAlly

This document is a recipe. Follow the steps in order to put FitAlly on a server that runs Dokploy. Dokploy is a self-hosted platform that builds Docker images and runs them.

Two scripts do most of the work. `scripts/setup.sh` sets up the deploy once, from your own computer. `scripts/restore.sh` loads a backup into a new database. You do a small number of steps by hand: the Google OAuth client, the test of the first deploy, and the install on Android.

Real values for one deployment (domains, emails, keys) do not go in this file.

## How a deploy works

There is one path to production:

1. You merge a pull request into `main`.
2. GitHub Actions runs every check: svelte-check, lint (with ShellCheck for the scripts), Vitest, and Playwright in Chromium and Firefox.
3. If all checks pass, GitHub Actions calls the `application.deploy` API of Dokploy.
4. Dokploy clones `main`, builds the image from `Dockerfile`, and starts the new container.
5. Docker calls `GET /api/health` to find out if the container is healthy.

Nothing else deploys. The workflow is in `.github/workflows/ci.yml`. Pull requests run the same checks but do not deploy.

## How the version reaches the build

The app shows its version (the short commit SHA) and its build date in Settings, under "About". Both are fixed when the image is built. The date is the UTC day.

Dokploy clones the repository with `git clone --depth 1` and keeps the `.git` folder. The build stage of `Dockerfile` runs `git rev-parse --short=7 HEAD` to get the SHA. It runs `date -u` to get the build date. It gives both to `pnpm build` as the environment variables `APP_VERSION` and `APP_BUILD_DATE`. Vite writes the values into the app code.

You do not set build arguments in Dokploy for this. `.dockerignore` must not exclude `.git`.

If the build folder has no `.git` folder, the build stops with an error. This happens, for example, in a git worktree. In that case, give the SHA as a build argument:

```sh
docker build --build-arg APP_VERSION="$(git rev-parse --short=7 HEAD)" -t fitally .
```

## Before you run the setup script

Get these things ready first. The script cannot make them.

1. A Dokploy server, and a domain name that points to it. In the steps, `<your domain>` means this domain, for example `fitally.example.com`.
2. GitHub connected to Dokploy. In Dokploy, open "Settings", then "Git", and add a GitHub provider. The provider must have access to the repository `dkelsen/fitness-app`.
3. A Dokploy API key. In Dokploy, open "Settings", then "Profile". Under "API/CLI Keys", click "Generate New Key".
4. A Cloudflare API token for the script. In the Cloudflare dashboard, open "My Profile", then "API Tokens", or the "API Tokens" page of the account. Make a token with these two permissions on your account: "Workers R2 Storage: Edit" and "Account API Tokens: Edit". The script uses it to make the bucket and a second, smaller token for the backups. You can delete this first token after the setup.
5. Your Cloudflare account ID. It is on the R2 overview page.
6. The Google OAuth client. See the next section.
7. These tools on your computer: `bash`, `curl`, `jq`, `openssl`, `age`, and the GitHub CLI `gh`. Log in to `gh` with `gh auth login`. For example, run `brew install jq age gh` on macOS.

## Create the Google OAuth client

FitAlly uses Google sign-in. Sign-in is only needed to sync. Google must know the app before it lets anyone sign in to it. An OAuth client is the record of the app at Google. It has a client ID and a client secret. Google has no public API to make an OAuth client, so you make it by hand.

1. Open the Google Cloud console at https://console.cloud.google.com and sign in.
2. Create a project. Name it `FitAlly`. Make sure that the new project is selected at the top of the page.
3. Open "Google Auth Platform". (In older versions of the console, this is "APIs & Services", then "OAuth consent screen".) Click "Get started".
4. Fill in the consent screen. This is the page that Google shows when you sign in:
   - App name: `FitAlly`.
   - User support email: your email.
   - Audience: "External".
   - Contact information: your email.
   - Agree to the policy, then click "Create".
5. Open "Audience". Click "Publish app" and confirm. FitAlly asks only for your email and basic profile, so Google does not need to review the app. (If you keep the app in "Testing" instead, add your Google account under "Test users".)
6. Open "Clients". Click "Create client".
7. Set "Application type" to "Web application". Name it `FitAlly`.
8. Under "Authorized JavaScript origins", add `https://<your domain>`.
9. Under "Authorized redirect URIs", add `https://<your domain>/api/auth/callback/google`. It must match exactly, with `https://` and no trailing slash. The setup script also prints these two URLs.
10. Click "Create". Copy the client ID and the client secret, and keep them in your password manager. Google can show the secret only once. The setup script asks for them.

If you change the domain later, change the two URLs in the client too. Otherwise Google shows the error `redirect_uri_mismatch` when you sign in.

## Run the setup script

Run the script from the root of the repository, on your own computer:

```sh
scripts/setup.sh --dry-run
scripts/setup.sh
```

With `--dry-run`, the script prints each action and calls nothing. Then run it without the flag. The script asks for each value that it needs. To skip the questions, set the values as environment variables first. The comment at the top of `scripts/setup.sh` lists them. The script never prints a secret.

You can run the script again at any time. It finds the resources that exist and makes only the missing ones. It does not change an environment variable that Dokploy already has. So it never changes `BETTER_AUTH_SECRET` or the R2 token after the first run.

The script does these things, in this order:

1. It makes the R2 bucket `fitally-backups` in the EU jurisdiction. R2 is the object storage of Cloudflare, with an S3-compatible API. You cannot change the jurisdiction of a bucket later.
2. It adds the lifecycle rule `expire-30d` to the bucket. R2 then deletes each backup 30 days after the upload, usually within one more day.
3. It makes the backup key pair with `age-keygen`, in `~/fitally-backup.key`. age is a small tool for file encryption. Only the public key goes to the server.
4. In Dokploy, it makes the project `fitally` and the Postgres 18 database `fitally-db` with a long random password. Then it deploys the database.
5. It makes the `fitally` application: GitHub source `dkelsen/fitness-app` on `main`, build type "Dockerfile" with `Dockerfile`, and the domain on port `3000` with HTTPS. It sets the environment variables and turns off auto-deploy. Then it deploys the app.
6. It makes the `fitally-backup` service: the same source, with `backup.Dockerfile` and no domain. It makes an R2 API token that can read and write only the backup bucket. It sets the environment variables, turns off auto-deploy, and deploys the service.
7. It adds the schedule `nightly backup` to `fitally-backup`. The schedule runs the command `backup` in `bash` at `0 3 * * *` (03:00 every day), in the time zone of your computer.
8. On GitHub, it sets the three Actions secrets of the deploy job.

### Keep the private key safe

When the script makes the key pair, it prints a warning. Then do these steps:

1. Put `~/fitally-backup.key` in your password manager.
2. Keep one offline copy, for example on a USB drive in a safe place.
3. Delete `~/fitally-backup.key` from your computer.

`fitally-backup.key` is the private key. Do not put it on the server, in Dokploy, or in the repository. If you lose it, nobody can restore the backups. The script refuses a key path inside the repository.

## The environment variables

The server reads its configuration from environment variables. `.env.example` lists each variable with a one-line description. The setup script sets them in Dokploy. This table tells you what each one is, if you must change one by hand on the "Environment" tab of the application.

| Variable               | Value                                                                                              |
| ---------------------- | -------------------------------------------------------------------------------------------------- |
| `ORIGIN`               | The public URL of the app, with `https://` and no trailing slash: `https://<your domain>`.         |
| `ALLOWED_EMAIL`        | The email of your Google account. It is the only account that can sign in. Capitals do not matter. |
| `GOOGLE_CLIENT_ID`     | The client ID from "Create the Google OAuth client".                                               |
| `GOOGLE_CLIENT_SECRET` | The client secret from "Create the Google OAuth client".                                           |
| `BETTER_AUTH_SECRET`   | A random value. The script makes it with `openssl rand -base64 32`.                                |
| `DATABASE_URL`         | The internal connection URL of `fitally-db`.                                                       |

The server signs the sign-in cookies with `BETTER_AUTH_SECRET`. Keep it secret. If you change it, everyone is signed out.

Every other Google account is refused: it sees "This account can't sync here", and the server stores nothing for it. If you change `ALLOWED_EMAIL`, the old account can no longer sign in.

The app starts without the sign-in variables. When a variable is missing, sign-in fails and the logs show `<name> is not set`.

Do not add `GOOGLE_FAKE_URL` in Dokploy. It is for tests only. The production image ignores it.

The backup service has its own variables:

| Variable               | Value                                                         |
| ---------------------- | ------------------------------------------------------------- |
| `DATABASE_URL`         | The same internal connection URL as the `fitally` application |
| `AGE_RECIPIENT`        | The age public key. It starts with `age1`                     |
| `R2_ACCOUNT_ID`        | Your Cloudflare account ID                                    |
| `R2_ACCESS_KEY_ID`     | The access key ID of the R2 API token for the bucket          |
| `R2_SECRET_ACCESS_KEY` | The secret access key of the same R2 API token                |
| `R2_BUCKET`            | The name of the bucket, `fitally-backups`                     |

If you need the public key again, run `age-keygen -y fitally-backup.key`.

Do not put real values in `.env.example` or in this file. `.dockerignore` keeps any `.env` file out of the image.

### How migrations run

You do not run migrations by hand. When a new container starts, it first applies the migrations in the `drizzle` folder to the database in `DATABASE_URL`. Then it starts the server.

If a migration fails, the container stops with an error before the server starts. The new container never becomes healthy, so Dokploy keeps the old container running. Open the deploy logs of the application in Dokploy and look for `migration failed` to see the error.

Migrations only add tables and columns. They never drop or rename anything. So the old container still works with the database while the new one starts. The rule is in `drizzle/README.md`.

## Set up the nightly backups

Every night, a backup job dumps the database, encrypts the dump, and uploads it to the R2 bucket. The setup script makes all the parts. This section tells you how they work and how to test them.

The job encrypts each dump with the age public key. Only the matching private key can decrypt the backups. The private key never goes on the server. So a person who gets into the server or the bucket cannot read the backups.

The job is `scripts/backup.sh`. It runs in the `fitally-backup` service, which Dokploy builds from `backup.Dockerfile`. The backup service does not run the app.

Dokploy also has built-in database backups. They can encrypt, but with a key that Dokploy keeps on the server ([Dokploy docs, "Encryption"](https://docs.dokploy.com/docs/core/actions#encryption)). So FitAlly does not use them.

The backup service does not deploy by itself. If a pull request changes `scripts/backup.sh` or `backup.Dockerfile`, click "Deploy" on `fitally-backup` in Dokploy after the merge.

### Test the first backup

Do this once after the setup script finishes, and after the first deploy of `fitally-backup` is done.

1. In Dokploy, open the `fitally-backup` application. Go to the "Schedules" tab.
2. Run the schedule `nightly backup` once by hand. Open its logs and make sure that the last line is `uploaded postgres/fitally-<date and time>.dump.age`.
3. In the Cloudflare dashboard, open the bucket. Make sure that the file is in the `postgres/` folder.

If the job fails, it stops with an error and uploads nothing. The log shows the cause, for example `backup failed: R2_BUCKET is not set`.

## The Actions secrets

The deploy job in GitHub Actions needs three secrets. The setup script sets them with `gh secret set`. The workflow reads them by these exact names:

| Secret                   | Value                                                                        |
| ------------------------ | ---------------------------------------------------------------------------- |
| `DOKPLOY_URL`            | The URL of your Dokploy dashboard, for example `https://dokploy.example.com` |
| `DOKPLOY_API_KEY`        | An API key for Dokploy                                                       |
| `DOKPLOY_APPLICATION_ID` | The ID of the `fitally` application in Dokploy                               |

If you make a new Dokploy API key, run the setup script again. It sets the three secrets again each time.

Auto-deploy is off for both applications. Dokploy can deploy each push to `main` by itself, but that deploy does not wait for the checks. So only GitHub Actions deploys. You can see the switch in Dokploy, on the "General" tab of the application, in the "Deploy Settings" card.

## Make sure that the deploy works

1. Push a commit to `main`, or merge a pull request.
2. On GitHub, open the "Actions" tab. Make sure that the "Deploy to Dokploy" job passes.
3. Open `https://<your domain>/api/health`. Make sure that `version` is the short SHA of the commit on `main`.
4. Open `https://<your domain>` and sign in with your Google account. Make sure that sign-in works.

## Install the app on Android

FitAlly is a progressive web app (PWA). You install it from the browser, not from an app store. After you install it, it opens in its own window, with no browser bar.

### With Firefox

1. Open Firefox on the phone. Go to `https://<your domain>`.
2. Tap the menu button (three dots).
3. Tap "Add app to Home screen". In older versions of Firefox, the item is "Install".
4. Tap "Add". If Android asks where to put the icon, accept the default.
5. Open FitAlly from the home screen. Make sure that it opens with no browser bar.

### With Chrome

1. Open Chrome on the phone. Go to `https://<your domain>`.
2. Tap the menu button (three dots).
3. Tap "Add to home screen", then "Install".
4. Open FitAlly from the home screen. Make sure that it opens with no browser bar.

## Restore a backup

Use this procedure after a data loss, and once as a test. `scripts/restore.sh` loads a backup into a new, empty database. It stops if the database already has tables. You need these things:

- The private key file `fitally-backup.key`, from your password manager
- `age`, `ssh`, and `rclone` on your computer
- SSH access to the Dokploy server
- The R2 values of the `fitally-backup` service in Dokploy: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`

### Make an empty database

1. In Dokploy, open the project `fitally`.
2. Click "Create Service", then "Database". Select "PostgreSQL" with version 18.
3. Name it `fitally-db-restore`. Set the database name to `fitally` and the user to `fitally`. Use a new long random password, for example from `openssl rand -hex 32`.
4. Click "Create", then click "Deploy". Do not start the `fitally` application on this database yet.

### Load the backup

Run the script on your own computer. Replace `<server>` with the SSH host of the Dokploy server:

```sh
scripts/restore.sh --ssh <server> --key fitally-backup.key
```

The script asks for each R2 value that is not set in the environment. Then it does these things:

1. It finds the container of `fitally-db-restore` on the server. It makes sure that the database has no tables.
2. It downloads the newest backup from the `postgres/` folder of the bucket. To get an older one, add `--backup fitally-<date and time>.dump.age`. To use a file that you already downloaded, add `--file <path>`.
3. It decrypts the backup into a private temporary folder.
4. It makes sure that the dump is a valid archive. Then it loads it with `pg_restore` in the database container, over SSH.
5. It lists the restored tables, and deletes the decrypted dump.

Add `--dry-run` to see each action first. `scripts/restore.sh --help` lists all the options.

If `pg_restore` stops with an error, delete `fitally-db-restore` in Dokploy, make it again, and run the script again.

### Use the restored database

Do these steps only after a data loss. For a test restore, delete `fitally-db-restore` after the script finishes.

1. On the page of `fitally-db-restore`, copy the "Internal Connection URL".
2. In the `fitally` application and in the `fitally-backup` application, set `DATABASE_URL` to this URL. Click "Save" in each.
3. Click "Deploy" in the `fitally` application. The new container applies the migrations that the backup does not have yet. Then it starts.
4. Open the app and sign in. Make sure that your data is there.
5. Click "Deploy" in the `fitally-backup` application. The next nightly backup uses the restored database.
