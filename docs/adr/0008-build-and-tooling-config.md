# Build and tooling config

One Docker image works everywhere: build-time values are fixed into the bundle, and server settings are read when the app runs. The service worker makes the app open offline and updates it quietly, with no prompt. Lint and Claude Code hooks hold the agent to the rules. This ADR records the build, lint and tooling decisions that the config files do not explain.

## The version and the build date are fixed at build time

The `Dockerfile` installs and builds with pnpm, then copies the result into a small Node 24 image. It fixes the version (the short commit SHA, from `git rev-parse --short=7 HEAD`) and the build date at build time. The values reach the app through Vite: `define` in `vite.config.ts` sets `__APP_VERSION__` and `__APP_BUILD_DATE__` (declared in `src/app.d.ts`), and the app reads them only through `#lib/version` (`src/lib/version.ts`). `version` is the short commit SHA in production and `"dev"` locally.

- Dokploy clones with `--depth 1` and keeps `.git`, so `git rev-parse` works in the image build. So `.dockerignore` must not exclude `.git`.
- When the build folder has no `.git`, for example a local `docker build` from a git worktree, set the build argument `APP_VERSION` (`ARG APP_VERSION` in the `build` stage). Otherwise the SHA comes from `.git`.

## Server settings are read at run time

The server environment variables in `src/env.ts` (`variables`) are read when the app runs, not when it is built, so one image works everywhere. They are optional in `src/env.ts` because the build has none of them. The code that needs one checks it, for example `src/lib/server/auth/index.ts`. See the SvelteKit docs on [environment variables](https://svelte.dev/docs/kit/environment-variables).

Every variable in `src/env.ts` must also be in `.env.example` and set by `scripts/setup.sh` (some on staging only). `scripts/setup.test.ts` fails if one is missing.

## Test-only pages exist only in the end-to-end build

`__E2E_BUILD__` (in `src/app.d.ts`, set by `define` in `vite.config.ts`) is true only in the end-to-end build, with `E2E_BUILD=1`. The test switches work only in that build: the fake Google URL in `src/lib/server/auth/index.ts`, and the test-only pages `src/routes/programs/test-deep` (used by `goDeepInPrograms` in `e2e/navigation.e2e.ts`) and `src/routes/programs/test-error` (a page that fails with a 500, used by `e2e/error-page.e2e.ts`). A production build leaves them out, even when the environment turns them on. `e2e/production-build.e2e.ts` checks this.

## The container starts the server by a URL import

`scripts/start.js` starts the server last, with `await import(new URL('../build/index.js', import.meta.url).href)`. adapter-node's server starts to listen when it is imported. The import uses a URL, not a string literal, so that type checks do not follow it into the build output.

## The service worker

`src/service-worker/index.ts` makes FitAlly open fully offline after the first visit, and updates it quietly.

- **Install.** It caches the app build (JS, CSS and the bundled fonts), the static files and the app shell, in one cache per version. Each request uses `cache: 'reload'`, which skips the HTTP cache. So the files without a hash in their name (the shell, the manifest and the icons) come fresh from the new version.
- **No `skipWaiting()`.** A new version installs in the background and waits. It takes over on the next launch, when no window uses the old version any more. There is no prompt. The browser checks for a new version on each navigation, so the open app keeps the old version, even across a reload.
- **Claim on the first visit.** `activate` calls `clients.claim()`, so the service worker controls the page of the first visit at once. On an update nothing changes on screen, because a waiting version activates only when no window is left open.
- **One shell.** SSR is off, so every page is the same shell. Every navigation gets the cached shell, which also makes pages that were never visited open offline.
- **Network.** The API (sign-in, health) and anything not cached always go to the network.
- **Absolute links.** The shell is the page served at `/`, so its links to the app's files must not be relative to the page. `vite.config.ts` sets `paths: { relative: false }`. The test "a page two levels deep opens from the service worker shell" in `e2e/pwa.e2e.ts` checks this.

## Fonts are bundled

The fonts are bundled with the app by Fontsource, never loaded from Google Fonts (`src/lib/styles/fonts.css`). The app bundles only the Latin subsets of the weights that the design uses.

## The Settings icon is from Material Symbols

The gear icon of the `settings` destination in `src/lib/navigation/destinations.ts` is Material Symbols "settings", Outlined, weight 400, 24px, under the Apache License 2.0. Source: <https://fonts.google.com/icons?selected=Material+Symbols+Outlined:settings>. It is a filled outline whose line is 2px wide at 24px, the same as our strokes.

## ESLint

- **`no-undef` is off** (`eslint.config.js`). typescript-eslint strongly recommends that TypeScript projects do not use it: see [their FAQ](https://typescript-eslint.io/troubleshooting/faqs/eslint/#i-get-errors-from-the-no-undef-rule-about-global-variables-not-being-defined-even-though-there-are-no-typescript-errors).
- **An empty `catch {}` is allowed** (`'no-empty': ['error', { allowEmptyCatch: true }]`). Before the comment ban, a `catch` that ignored an error on purpose held a comment with the reason, so the block was not empty. Comments are now banned (`CODING_STANDARDS.md`, "Comments"), so an empty `catch {}` is how the code says "ignore this error on purpose". The reason goes into the ADR of the area. For example, the auth session on the device ignores storage errors and offline server errors.

## The DESIGN.md linter fails on warnings

Google's DESIGN.md linter exits 0 on warnings. So `scripts/lint-design.ts` (`pnpm lint:design`) reads its JSON summary and exits 1 on any error or warning. It prints only the errors and warnings.

`scripts/design-md-hook.sh` runs after the agent edits or writes a file (the `PostToolUse` hook in `.claude/settings.json`). When the file is `DESIGN.md`, it runs the linter. On an error or a warning it exits 2: Claude Code then shows the findings to the agent, and the agent fixes them. For other files it exits 0.

## Claude Code hooks

**The commit guard.** `scripts/agent-commit-guard.sh` runs before every Bash call (the `PreToolUse` hook). When the call is a `git commit` that would include a decision file or an agent-instruction file, it answers "ask": Claude Code shows the command to the human, who approves or declines it. Any other call passes.

- Why: the git-workflow skill says that these files are committed only after the human approves the exact diff. Agents read "move it to the PR" as that approval, and committed wording that the human had never seen. The hook makes the approval a prompt.
- `protected_re` lists the decision and agent-instruction files: the first two rows of the git-workflow skill's table.
- Which changed files count: staged files always count. Unstaged and untracked files count when the command names them or stages everything (`git add -A`, `git add .`, `git add -u`, `git commit -a`).

**The stop check.** `scripts/agent-stop-check.sh` runs when the agent wants to stop (the `Stop` hook). When the working tree has changes, it runs the type check and the unit tests. If they fail, it exits 2: Claude Code shows the output to the agent, and the agent keeps working until they pass. When nothing changed since the last commit, there is nothing new to check, so it exits at once. CI checks the commits.
