# Research: light stack options for a single-user, self-hosted PWA with a backend

Ticket: https://github.com/dkelsen/fitness-app/issues/2 (parent map: #1).
Researched 2026-12-07 against official docs, repos and release data. This file reports options and trade-offs. It does **not** pick the stack; a later grilling ticket decides.

## Brief (criteria)

1. Android-first installable PWA plus a backend from day one.
2. Auth: Google sign-in, allow-list of one account, no registration.
3. Deploy: one container (or small compose) on Dokploy, Ubuntu VPS, ~8 GB RAM.
4. SQLite-class storage.
5. File storage ready for future progress photos.
6. TypeScript-friendly.
7. Light and nimble to work on.
8. Logging **Sets** must survive poor gym signal.
9. Easy for someone else to fork and self-host.
10. Future modules (nutrition with food-database lookups, mood, body metrics) are easy to add.

## Facts that apply to every option

- **Offline is a client concern in all three options.** None of the backends gives offline writes for free. The PocketBase JS SDK has no offline mode or write queue; it only auto-cancels duplicate pending requests and auto-reconnects realtime ([pocketbase/js-sdk README](https://github.com/pocketbase/js-sdk)). So every option needs the same client pattern: write each **Set** to IndexedDB first (for example with [Dexie](https://dexie.org/docs/), "a minimalistic, high-performance wrapper for IndexedDB"), keep an outbox, and push it to the server when online. Client-generated IDs make the push idempotent.
- **Background Sync helps on Android, not elsewhere.** The Background Synchronization API is "Limited availability ... not Baseline" and needs HTTPS ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API)); in practice it is a Chromium feature, which fits an Android-first app. Workbox's `BackgroundSyncPlugin` queues failed requests in IndexedDB and replays them; where the API is missing it replays "whenever your service worker starts up", and it only queues on network errors, not 4xx/5xx ([workbox-background-sync](https://developer.chrome.com/docs/workbox/modules/workbox-background-sync)). Treat it as a bonus on top of the app-level outbox, not the core mechanism.
- **App-shell caching** (so the app opens with no signal) is available in all options: SvelteKit bundles and auto-registers `src/service-worker` ([SvelteKit service workers](https://svelte.dev/docs/kit/service-workers)); for a plain Vite SPA, `vite-plugin-pwa` generates the manifest, a Workbox service worker and the registration script ([vite-plugin-pwa guide](https://vite-pwa-org.netlify.app/guide/)). SvelteKit warns that "stale data might be worse than data that's unavailable while offline", and that a new service worker only takes over once all tabs using the old one close.
- **Dokploy** builds an Application from Nixpacks (default), Railpack, a Dockerfile, Heroku or Paketo buildpacks, or Static ([build types](https://docs.dokploy.com/docs/core/applications/build-type)). Files outside persistent volumes "can disappear after a restart or a new deployment", so the SQLite file and uploads must live on a Volume or Bind ([applications](https://docs.dokploy.com/docs/core/applications)). Any option below is one container plus one volume.

## Option A: PocketBase + static PWA (SvelteKit `adapter-static` or Vite React)

PocketBase is "an open source backend consisting of embedded database (SQLite) with realtime subscriptions, builtin auth management" and a REST-ish API, shipped as one executable ([docs](https://pocketbase.io/docs/)). The PWA is a client-side SPA talking to it through the JS SDK.

| Criterion | Assessment |
|---|---|
| PWA + backend | Backend is ready-made. PocketBase recommends "a traditional client-side SPA" and says SSR meta-frameworks "comes with many complications" ([how to use](https://pocketbase.io/docs/how-to-use/)). |
| Google allow-list auth | Google OAuth2 is built in via `authWithOAuth2({ provider: 'google' })` ([auth](https://pocketbase.io/docs/authentication/)). The docs do not describe an allow-list. API rules support `@request.context` (e.g. `@request.context != "oauth2"`) on the create rule ([API rules](https://pocketbase.io/docs/api-rules-and-filters/)), so one could pre-create the single user and block OAuth2 sign-up, or add a hook that checks the email. **Unverified**: needs a quick spike to confirm OAuth2 login still works for the pre-created user with that rule. |
| One container on Dokploy | Very easy. No official image, but the docs give a minimal Dockerfile; mount a volume at `/pb/pb_data` ([going to production](https://pocketbase.io/docs/going-to-production/)). Static PWA files can be served by the same process. |
| SQLite storage | Native. Built-in backups (ZIP of `pb_data`, local or S3) ([going to production](https://pocketbase.io/docs/going-to-production/)). |
| Files / photos | Best of the three out of the box: local `pb_data/storage` or S3, image thumbnails, and protected files gated by the collection view rule with short-lived tokens ([files](https://pocketbase.io/docs/files-handling/)). |
| TypeScript | Client: yes (SDK generics). Server: custom logic is Go or an embedded JS VM that is "not a Node.js or browser environment", ES5 with most of ES6, CommonJS only, "you can't use directly TypeScript" (transpile first; types in `pb_data/types.d.ts`) ([JS overview](https://pocketbase.io/docs/js-overview/)). Schema lives in the admin UI / migrations, not in TS types. |
| Lightness | Lightest runtime (one Go binary). Little backend code to write. |
| Offline Sets | Nothing built in (see shared facts). Outbox pattern on the client. |
| Fork / self-host | Easiest for a non-developer: one binary or tiny Dockerfile, admin dashboard included. |
| Future modules | Easy for CRUD-shaped modules (new collections + rules). Food-database lookups need server code in Go or the limited JS VM, or a call straight from the client. |
| Risks | Pre-1.0: "full backward compatibility is not guaranteed before reaching v1.0.0" and "NOT recommended for production critical applications yet" ([docs](https://pocketbase.io/docs/)). The GitHub repos `pocketbase/pocketbase` and `pocketbase/js-sdk` are **archived** (Oct 2026); the README says "The repo has moved to https://ganigeorgiev.com/pocketbase/pocketbase" (fetching that URL returned 404 on 2026-12-07). Docs show v0.43.0; the last GitHub release is v0.40.6 (2026-10-23). Bus factor of one maintainer. |

## Option B: SvelteKit full-stack (`adapter-node`) + SQLite via Drizzle + Better Auth

One TypeScript app: UI, server routes and DB access in the same SvelteKit project, built to a Node server.

| Criterion | Assessment |
|---|---|
| PWA + backend | Both in one project. Service worker support is built in and auto-registered ([service workers](https://svelte.dev/docs/kit/service-workers)). SvelteKit is active (`@sveltejs/kit@3.5.0`, 2026-12-04, per GitHub releases). |
| Google allow-list auth | Better Auth: Google via `socialProviders.google` ([Google](https://www.better-auth.com/docs/authentication/google)); `disableSignUp` / `disableImplicitSignUp`, plus a `user.validateUserInfo` hook that can "reject an OAuth identity before Better Auth creates a user" by email ([OAuth concepts](https://www.better-auth.com/docs/concepts/oauth)). A one-email allow-list is a few lines and documented. |
| One container on Dokploy | `node build` serves the app; set `ORIGIN`, `PORT`; `.env` is not auto-loaded in production ([adapter-node](https://svelte.dev/docs/kit/adapter-node)). One Dockerfile, volume for the DB and uploads. |
| SQLite storage | Drizzle supports `better-sqlite3`, `node:sqlite` and `libsql`, with drizzle-kit migrations ([Drizzle SQLite](https://orm.drizzle.team/docs/get-started-sqlite)). `node:sqlite` is at stability 1.2 "Release candidate" since Node v25.7.0 ([Node docs](https://nodejs.org/api/sqlite.html)); `better-sqlite3` is the conservative choice. Better Auth has a Drizzle SQLite adapter and schema generator ([Drizzle adapter](https://www.better-auth.com/docs/adapters/drizzle)). Backups are your job (e.g. `sqlite3 .backup` on a schedule). |
| Files / photos | Not built in: write uploads to the volume yourself, or add S3 later. Note `BODY_SIZE_LIMIT` defaults to 512 kB; raise it for photos ([adapter-node](https://svelte.dev/docs/kit/adapter-node)). |
| TypeScript | End to end: schema, queries, server routes and UI share types. |
| Lightness | One process, one language, one repo. More code to own than A (auth wiring, uploads, backups), but each piece is small. |
| Offline Sets | Outbox pattern on the client (see shared facts); SvelteKit gives the service worker hook. |
| Fork / self-host | Good: one Dockerfile and one env file (Google client ID/secret, allowed email, origin). No admin UI. |
| Future modules | Good: new routes + Drizzle tables in the same codebase; server-side food-database calls are plain TS `fetch`. Risk is that UI and server code mix unless kept in clear module folders. |
| Risks | Framework churn (SvelteKit went to v3). Better Auth releases very often (v1.7.30 on 2026-12-07). |

## Option C: Hono API + SQLite via Drizzle + Better Auth, separate Vite PWA

A small TS API server and a separate SPA (React or Svelte with `vite-plugin-pwa`). Hono serves the built SPA as static files, so it still ships as one container.

| Criterion | Assessment |
|---|---|
| PWA + backend | Clear split: pure SPA + JSON API. Hono is "a small, simple, and ultrafast web framework built on Web Standards", runs on Node, Bun, Deno ([Hono](https://hono.dev/docs/)); active (v4.13.23, 2026-11-26). |
| Google allow-list auth | Same as B (Better Auth). |
| One container on Dokploy | One Node (or Bun) process serving API + static files, plus a volume. Slightly more build setup than B (two builds into one image). |
| SQLite storage | Same as B (Drizzle). |
| Files / photos | Same as B: hand-rolled. |
| TypeScript | End to end via Hono RPC: export `AppType`, use `hc<AppType>` on the client. Caveats: `strict` on both sides, matching Hono versions, project references, IDE slowdown with many routes ([RPC guide](https://hono.dev/docs/guides/rpc)). |
| Lightness | Smallest server framework; most explicit. More glue than B (two projects, routing, SPA serving). |
| Offline Sets | Same outbox pattern; the pure-SPA split fits a local-first client well, because the UI never depends on server rendering. |
| Fork / self-host | Same as B. |
| Future modules | Good: API modules and UI modules are cleanly separated; the API could later serve another client. |
| Risks | More decisions to make yourself (router, state, layout of the monorepo). |

## Side-by-side

| | A: PocketBase + SPA | B: SvelteKit full-stack | C: Hono API + SPA |
|---|---|---|---|
| Backend code to write | Least | Medium | Most |
| Auth allow-list | Possible, needs a spike | Documented | Documented |
| Photos / files | Built in (thumbs, protected) | DIY | DIY |
| TS on the server | Weak (Go or ES5-ish JS VM) | Full | Full |
| Offline Sets | Client outbox | Client outbox | Client outbox |
| Fork / self-host | Easiest (binary + admin UI) | Easy | Easy |
| Maturity risk | Pre-1.0, repo moved off GitHub | Framework churn | Low |

## Lean (not a decision)

A slight lean to **B (SvelteKit + Drizzle/SQLite + Better Auth)**: it meets the TypeScript and "light, one project" goals best, has a documented one-account allow-list, and keeps future modules in plain TS. **A** is the strongest pick if minimum backend code and built-in photo handling matter more than server-side TypeScript, but its pre-1.0 status and the move off GitHub add risk for a project others should fork. **C** is the better fit if a strict SPA/API split (local-first client) matters more than having one project.

Whatever is chosen, offline **Set** logging is the same piece of work: IndexedDB store + outbox + idempotent sync endpoint. It is worth its own design decision.

## Open questions for the grilling ticket

- Is built-in photo handling (A) worth giving up server-side TypeScript?
- Is a pure SPA (A, C) preferred over SvelteKit SSR (B) for the offline-first client?
- `better-sqlite3` (native module) or `node:sqlite` (built in, release candidate)?
- PocketBase allow-list: confirm with a short spike if A stays in the running.
