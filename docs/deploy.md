# Deploy FitAlly

This document is a recipe. Follow the steps in order to put FitAlly on a server that runs Dokploy. Dokploy is a self-hosted platform that builds Docker images and runs them.

Real values for one deployment (domains, emails, keys) do not go in this file.

## How a deploy works

There is one path to production:

1. You merge a pull request into `main`.
2. GitHub Actions runs every check: svelte-check, lint, Vitest, and Playwright in Chromium and Firefox.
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

## Create the Google OAuth client

FitAlly uses Google sign-in. Sign-in is only needed to sync. Google must know the app before it lets anyone sign in to it. An OAuth client is the record of the app at Google. It has a client ID and a client secret.

You need the domain of the app, for example `fitally.example.com`. In the steps, `<your domain>` means this domain.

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
9. Under "Authorized redirect URIs", add `https://<your domain>/api/auth/callback/google`. It must match exactly, with `https://` and no trailing slash.
10. Click "Create". Copy the client ID and the client secret, and keep them in your password manager. Google can show the secret only once. You use them as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in "Set the environment variables".

If you change the domain later, change the two URLs in the client too. Otherwise Google shows the error `redirect_uri_mismatch` when you sign in.

## Create the Dokploy app

You need a Dokploy server and a domain name that points to it.

1. In Dokploy, open your project, or create one.
2. Click "Create Service", then "Application". Name it `fitally`.
3. On the "General" tab, select "GitHub" as the provider. Select the repository `dkelsen/fitness-app` and the branch `main`.
4. Under "Build Type", select "Dockerfile". Set the Dockerfile path to `Dockerfile`.
5. On the "Domains" tab, add your domain. Set the container port to `3000` and turn on HTTPS.

## Create the Postgres database

The app keeps its data in a Postgres database that Dokploy runs. Create the database in the same Dokploy project as the app, so that the app can reach it on the internal network.

1. In Dokploy, open the project of the `fitally` application.
2. Click "Create Service", then "Database". Select "PostgreSQL".
3. Name it `fitally-db`. Set the database name to `fitally` and the user to `fitally`. Use a long random password, for example from `openssl rand -base64 32`.
4. Click "Create", then click "Deploy" on the database page.
5. On the database page, find "Internal Connection URL". Copy it. It looks like `postgresql://fitally:<password>@<internal host>:5432/fitally`. You use it as `DATABASE_URL` in the next section.

Do not use the external connection URL, and do not expose the database port. Only the app needs the database.

### How migrations run

You do not run migrations by hand. When a new container starts, it first applies the migrations in the `drizzle` folder to the database in `DATABASE_URL`. Then it starts the server.

If a migration fails, the container stops with an error before the server starts. The new container never becomes healthy, so Dokploy keeps the old container running. Open the deploy logs of the application in Dokploy and look for `migration failed` to see the error.

Migrations only add tables and columns. They never drop or rename anything. So the old container still works with the database while the new one starts. The rule is in `drizzle/README.md`.

## Set the environment variables

The server reads its configuration from environment variables. `.env.example` lists each variable with a one-line description.

1. Open the "Environment" tab of the `fitally` application in Dokploy.
2. Add each variable from `.env.example` with its real value. Do not add the variables of the backup service. They go in "Set up the nightly backups". Do not add `GOOGLE_FAKE_URL`: it is for tests only. The production image ignores it. Only the test build reads it, and that build is never deployed.
3. Set these variables:

   | Variable               | Value                                                                                                  |
   | ---------------------- | ------------------------------------------------------------------------------------------------------ |
   | `ORIGIN`               | The public URL of the app, with `https://` and no trailing slash, for example `https://<your domain>`. |
   | `ALLOWED_EMAIL`        | The email of your Google account. It is the only account that can sign in. Capitals do not matter.     |
   | `GOOGLE_CLIENT_ID`     | The client ID from "Create the Google OAuth client".                                                   |
   | `GOOGLE_CLIENT_SECRET` | The client secret from "Create the Google OAuth client".                                               |
   | `BETTER_AUTH_SECRET`   | A new random value. Make one with `openssl rand -base64 32`.                                           |
   | `DATABASE_URL`         | The internal connection URL from "Create the Postgres database".                                       |

   The server signs the sign-in cookies with `BETTER_AUTH_SECRET`. Keep it secret. If you change it, everyone is signed out.

   Every other Google account is refused: it sees "This account can't sync here", and the server stores nothing for it. If you change `ALLOWED_EMAIL`, the old account can no longer sign in.

4. Click "Save".

The app starts without the sign-in variables. When a variable is missing, sign-in fails and the logs show `<name> is not set`.

Do not put real values in `.env.example` or in this file. `.dockerignore` keeps any `.env` file out of the image.

## Set up the nightly backups

Every night, a backup job dumps the database, encrypts the dump, and uploads it to a Cloudflare R2 bucket. R2 is the object storage of Cloudflare, with an S3-compatible API.

The job encrypts each dump with an age public key. age is a small tool for file encryption. Only the matching private key can decrypt the backups. The private key never goes on the server. So a person who gets into the server or the bucket cannot read the backups.

The job is `scripts/backup.sh`. It runs in a small backup service that Dokploy builds from `backup.Dockerfile`. The backup service does not run the app.

Dokploy also has built-in database backups. They can encrypt, but with a key that Dokploy keeps on the server ([Dokploy docs, "Encryption"](https://docs.dokploy.com/docs/core/actions#encryption)). So FitAlly does not use them.

### Create the R2 bucket

1. Log in to the Cloudflare dashboard. Open "R2 Object Storage".
2. Click "Create bucket". Name it, for example `fitally-backups`.
3. Under "Location", select "Specify jurisdiction", then "European Union". You cannot change the jurisdiction later.
4. Click "Create bucket".
5. Open the bucket. Go to "Settings", then "Object Lifecycle Rules". Click "Add rule".
6. Name the rule `expire-30d`. Apply it to all objects. Set it to delete objects 30 days after upload. Click "Save".

R2 now deletes each backup 30 days after the upload, usually within one more day. The job itself deletes nothing.

You can also do steps 2 to 6 with Wrangler, the command-line tool of Cloudflare:

```sh
npx wrangler r2 bucket create fitally-backups --jurisdiction eu
npx wrangler r2 bucket lifecycle add fitally-backups expire-30d --expire-days 30 --jurisdiction eu
```

### Make an R2 API token

1. In "R2 Object Storage", click "Manage API tokens", then "Create API token".
2. Set the permission to "Object Read & Write".
3. Limit the token to the backup bucket only.
4. Click "Create". Copy the "Access Key ID" and the "Secret Access Key". Cloudflare shows the secret only once.
5. Copy your "Account ID". It is on the R2 overview page.

### Make the encryption key pair

Make the key pair on your own computer, not on the server.

1. Install age. For example, run `brew install age` on macOS or `apt install age` on Debian and Ubuntu.
2. Run this command:

   ```sh
   age-keygen -o fitally-backup.key
   ```

3. The command prints `Public key: age1...`. Copy the public key. You use it as `AGE_RECIPIENT`.
4. Keep `fitally-backup.key` in your password manager. Also keep one offline copy, for example on a USB drive in a safe place.

`fitally-backup.key` is the private key. Do not put it on the server, in Dokploy, or in the repository. If you lose it, nobody can restore the backups.

If you need the public key again, run `age-keygen -y fitally-backup.key`.

### Create the backup service

1. In Dokploy, open the project of the `fitally` application.
2. Click "Create Service", then "Application". Name it `fitally-backup`.
3. On the "General" tab, select "GitHub" as the provider. Select the repository `dkelsen/fitness-app` and the branch `main`.
4. Under "Build Type", select "Dockerfile". Set the Dockerfile path to `backup.Dockerfile`.
5. Do not add a domain. The backup service has no web page.
6. On the "General" tab, in the "Deploy Settings" card, turn off the "Autodeploy" switch.
7. On the "Environment" tab, add the variables in the table below. Click "Save".
8. Click "Deploy".

| Variable               | Value                                                                     |
| ---------------------- | ------------------------------------------------------------------------- |
| `DATABASE_URL`         | The same internal connection URL as the `fitally` application             |
| `AGE_RECIPIENT`        | The public key from "Make the encryption key pair". It starts with `age1` |
| `R2_ACCOUNT_ID`        | Your Cloudflare account ID                                                |
| `R2_ACCESS_KEY_ID`     | The access key ID of the R2 API token                                     |
| `R2_SECRET_ACCESS_KEY` | The secret access key of the R2 API token                                 |
| `R2_BUCKET`            | The name of the bucket, for example `fitally-backups`                     |

`.env.example` also lists these variables. The `fitally` application does not need them.

The backup service does not deploy by itself. If a pull request changes `scripts/backup.sh` or `backup.Dockerfile`, click "Deploy" on `fitally-backup` after the merge.

### Run the job every night

1. Open the `fitally-backup` application in Dokploy. Go to the "Schedules" tab.
2. Add a schedule. Name it `nightly backup`.
3. Set the cron expression to `0 3 * * *`. This runs the job at 03:00 every day. Set the time zone to your own time zone.
4. Set the shell to `bash` and the command to `backup`.
5. Save the schedule.
6. Run the schedule once by hand. Open its logs and make sure that the last line is `uploaded postgres/fitally-<date and time>.dump.age`.
7. In the Cloudflare dashboard, open the bucket. Make sure that the file is in the `postgres/` folder.

If the job fails, it stops with an error and uploads nothing. The log shows the cause, for example `backup failed: R2_BUCKET is not set`.

## Add the Actions secrets

The deploy job in GitHub Actions needs three secrets. The workflow reads them by these exact names:

| Secret                   | Value                                                                        |
| ------------------------ | ---------------------------------------------------------------------------- |
| `DOKPLOY_URL`            | The URL of your Dokploy dashboard, for example `https://dokploy.example.com` |
| `DOKPLOY_API_KEY`        | An API key for Dokploy                                                       |
| `DOKPLOY_APPLICATION_ID` | The ID of the `fitally` application in Dokploy                               |

1. In Dokploy, open "Settings", then "Profile". Under "API/CLI Keys", click "Generate New Key". Copy the key.
2. In Dokploy, open the `fitally` application. The application ID is the last part of the page URL. Copy it.
3. On GitHub, open the repository. Go to "Settings", then "Secrets and variables", then "Actions".
4. Click "New repository secret" and add each of the three secrets in the table.

## Turn off auto-deploy

Dokploy can deploy each push to `main` by itself. That deploy does not wait for the checks. You must turn it off, so that only GitHub Actions deploys.

1. In Dokploy, open the `fitally` application.
2. On the "General" tab, find the "Deploy Settings" card.
3. Turn off the "Autodeploy" switch.

## Make sure that the deploy works

1. Push a commit to `main`, or merge a pull request.
2. On GitHub, open the "Actions" tab. Make sure that the "Deploy to Dokploy" job passes.
3. Open `https://<your domain>/api/health`. Make sure that `version` is the short SHA of the commit on `main`.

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

## Restore a backup into an empty database

Use this procedure after a data loss, and once as a test. You need these things:

- The private key file `fitally-backup.key`
- age and `pg_restore` of Postgres 18 on your computer
- SSH access to the Dokploy server

### Get the backup and decrypt it

Do these steps on your own computer.

1. In the Cloudflare dashboard, open the backup bucket, then the `postgres/` folder.
2. Download the backup that you want, for example the newest one. Its name is `fitally-<date and time>.dump.age`.
3. Decrypt it:

   ```sh
   age --decrypt --identity fitally-backup.key --output fitally.dump fitally-<date and time>.dump.age
   ```

4. Make sure that the dump has the tables:

   ```sh
   pg_restore --list fitally.dump
   ```

`fitally.dump` holds all your data without encryption. Delete it when you finish.

### Make an empty database

1. In Dokploy, open the project of the `fitally` application.
2. Click "Create Service", then "Database". Select "PostgreSQL" with version 18.
3. Name it `fitally-db-restore`. Set the database name to `fitally` and the user to `fitally`. Use a new long random password.
4. Click "Create", then click "Deploy". Do not start the `fitally` application on this database yet.

### Load the backup into the empty database

The database has no external port. So you send the dump over SSH to `pg_restore` in the database container.

1. On the Dokploy server, find the name of the database container:

   ```sh
   docker ps --filter name=fitally-db-restore --format '{{.Names}}'
   ```

2. On your computer, run this command. Replace `<server>` with the SSH host of the Dokploy server and `<container>` with the name from step 1:

   ```sh
   ssh <server> docker exec -i <container> pg_restore --no-owner --no-acl --exit-on-error -U fitally -d fitally < fitally.dump
   ```

3. Make sure that the tables are there:

   ```sh
   ssh <server> docker exec <container> psql -U fitally -d fitally -c '\dt *.*'
   ```

If `pg_restore` stops with an error, the database is not empty. Delete `fitally-db-restore`, make it again, and load the backup again.

### Use the restored database

Do these steps only after a data loss. For a test restore, delete `fitally-db-restore` after step 3 of the previous section.

1. On the page of `fitally-db-restore`, copy the "Internal Connection URL".
2. In the `fitally` application and in the `fitally-backup` application, set `DATABASE_URL` to this URL. Click "Save" in each.
3. Click "Deploy" in the `fitally` application. The new container applies the migrations that the backup does not have yet. Then it starts.
4. Open the app and sign in. Make sure that your data is there.
5. Click "Deploy" in the `fitally-backup` application. The next nightly backup uses the restored database.
6. Delete `fitally.dump` from your computer.
