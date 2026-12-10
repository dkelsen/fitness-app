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

## Create the Dokploy app

You need a Dokploy server and a domain name that points to it.

1. In Dokploy, open your project, or create one.
2. Click "Create Service", then "Application". Name it `fitally`.
3. On the "General" tab, select "GitHub" as the provider. Select the repository `dkelsen/fitness-app` and the branch `main`.
4. Under "Build Type", select "Dockerfile". Set the Dockerfile path to `Dockerfile`.
5. On the "Domains" tab, add your domain. Set the container port to `3000` and turn on HTTPS.

## Set the environment variables

The server reads its configuration from environment variables. `.env.example` lists each variable with a one-line description.

1. Open the "Environment" tab of the `fitally` application in Dokploy.
2. Add each variable from `.env.example` with its real value. Do not add `E2E_ROUTES`: it is for tests only.
3. Set `ORIGIN` to the public URL of the app, with `https://` and no trailing slash.
4. Click "Save".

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
