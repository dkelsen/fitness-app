# FitAlly

FitAlly is a personal workout tracker. You plan your own lifting Programs and log each Lifting Session. It is a web app that you install on your phone (a PWA). It works fully offline, and it syncs your data between your devices when you are online. One person uses it, on their own server.

AI agents (in the [Pi](https://github.com/earendil-works/pi) coding agent) write most of the code. A human owns the decisions and checks the results. This file explains how the app is built. [docs/software-factory.md](docs/software-factory.md) explains how the work gets done and how we know that it works.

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

The end-to-end tests (`pnpm test:e2e`) need Docker running. They start Postgres 18 in a container (`scripts/e2e-db.ts`).

### Upgrade Better Auth

Better Auth's tables in `src/lib/server/db/auth-schema.ts` are as its CLI made them for Drizzle and Postgres. Make them again only when you upgrade Better Auth, and keep the change additive (`drizzle/README.md`):

1. Write a throwaway config file that exports `auth = createAuth({...})` from `src/lib/server/auth/auth.ts`. Dummy values are fine.
2. Run `pnpm dlx auth@<version> generate --config <file> --output <file>`.
3. Copy the tables into `auth-schema.ts`.
4. Run `pnpm db:generate`.

## How the software factory works

AI agents build FitAlly in a fixed process: the "software factory". The Owner approves the spec and its Scenarios, agents write the tests first and then the code, fresh agents review it, and automatic checks must pass before the Owner merges. [docs/software-factory.md](docs/software-factory.md) shows each step, the checks that stop a bad change, and what the Owner does.

## Credits

- The starter Exercises come from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (`dist/exercises.json`), in the public domain under the Unlicense. We take only facts from it: the movements and the Muscles they train. The names and Muscles are our own choice, and we added a few Exercises by hand.
- The Settings icon is Material Symbols ["settings"](https://fonts.google.com/icons?selected=Material+Symbols+Outlined:settings), Outlined, weight 400, 24px, under the Apache License 2.0.
