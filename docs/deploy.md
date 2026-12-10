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
2. Add each variable from `.env.example` with its real value. Do not add `E2E_ROUTES` or `GOOGLE_FAKE_URL`: they are for tests only. If `GOOGLE_FAKE_URL` is set, sign-in does not use the real Google. When `ORIGIN` starts with `https://`, the server refuses to sign anyone in while it is set.
3. Set these variables:

   | Variable               | Value                                                                                                  |
   | ---------------------- | ------------------------------------------------------------------------------------------------------ |
   | `ORIGIN`               | The public URL of the app, with `https://` and no trailing slash, for example `https://<your domain>`. |
   | `GOOGLE_CLIENT_ID`     | The client ID from "Create the Google OAuth client".                                                   |
   | `GOOGLE_CLIENT_SECRET` | The client secret from "Create the Google OAuth client".                                               |
   | `BETTER_AUTH_SECRET`   | A new random value. Make one with `openssl rand -base64 32`.                                           |
   | `DATABASE_URL`         | The internal connection URL from "Create the Postgres database".                                       |

   The server signs the sign-in cookies with `BETTER_AUTH_SECRET`. Keep it secret. If you change it, everyone is signed out.

4. Click "Save".

The app starts without the sign-in variables. When a variable is missing, sign-in fails and the logs show `<name> is not set`.

Do not put real values in `.env.example` or in this file. `.dockerignore` keeps any `.env` file out of the image.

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
