# Sign-in and the Auth Session

The Owner signs in with Google, through Better Auth, and only to sync. Only the Owner's account can sign in or sync. A Device remembers who is signed in, so signal loss never makes the Owner look signed out. These decisions were code comments before. Each section names the code it applies to.

## Google only, with no email and password

Sign-in uses Better Auth with Google only: no email and password, and no sign-up page. Email-and-password sign-in is off. Also, its endpoints are disabled, so they answer 404. They could never work, but this way they don't exist at all.

`auth.ts` takes every setting as an argument and imports nothing from SvelteKit. So the Better Auth CLI and Vitest can load it too. The app's instance is in `index.ts`, made on the first request under `/api/auth` (see [ADR 0002](0002-sync-and-local-store-details.md), "The server database").

Where: `src/lib/server/auth/auth.ts`, `createAuth` and `EMAIL_AND_PASSWORD_PATHS`; `src/lib/server/auth/index.ts`, `getAuth`.

## Only the Owner's account can sign in or sync

The allowed email (`ALLOWED_EMAIL`) names the Owner's Google account.

- Any other Google account is refused before its user row exists. So the database only ever holds the Owner.
- A user row from before `ALLOWED_EMAIL` changed gets no new Auth Session either.
- The sync endpoint checks the email on every request. So an Auth Session from before `ALLOWED_EMAIL` changed can't sync (403).

After a refused sign-in, the callback sends the browser to Settings with `?error=ACCOUNT_NOT_ALLOWED`. Settings first drops the marker, so back from the dialog and a reload land on plain Settings. Then it opens a dialog that explains. The dialog's confirm button names what it does (Material 3: no "OK"): it opens Google's account picker.

Where: `src/lib/server/auth/auth.ts`, `ACCOUNT_NOT_ALLOWED`, `refuseOthers`, `databaseHooks.user.create.before` and `databaseHooks.session.create.before`; `src/lib/server/sync/sync.ts`, the `isAllowedEmail` check in `createSyncHandler`; `src/routes/settings/+page.svelte`, the first `onMount`.

## Better Auth settings

- **Account picker.** Google always shows its account picker (`prompt: 'select_account'`), so the Owner can pick the right account when the Device has several.
- **Auth Session length.** An Auth Session lasts a year. It is renewed when the app asks for it more than a day after the last renewal. So the Owner almost never signs in again.
- **Client address.** Behind Dokploy's proxy, the client's address is in `X-Forwarded-For`.
- **Error page.** A failed sign-in without its own error page, for example a stale callback, lands on Settings.

Where: `src/lib/server/auth/auth.ts`, `createAuth`: `socialProviders.google.prompt`, `session`, `advanced.ipAddress` and `onAPIError`.

## Rate limiting is off only in the end-to-end tests

The end-to-end tests sign in many times in a row from one address, more than the rate limit allows. So rate limiting is off only when the server uses the fake Google. Production always has it on.

Where: `src/lib/server/auth/auth.ts`, `AuthOptions.rateLimit`; `src/lib/server/auth/index.ts`, `getAuth`.

## Production always uses the real Google

Only the end-to-end test build (`E2E_BUILD=1`, see `vite.config.ts`) can use the fake Google. In any other build, the fake Google's URL is always undefined. The check against `__E2E_BUILD__` is fixed at build time, so the production image ignores `GOOGLE_FAKE_URL` even when it is set. The unit tests of this run as a production build, because Vitest sets no `E2E_BUILD`.

Where: `src/lib/server/auth/index.ts`, `googleFakeUrl`; tested in `src/lib/server/auth/index.test.ts`.

## How the fake Google works

The fake Google is for tests only. It fakes the Google endpoints that the server calls during sign-in, so no test touches the real Google or the internet. A test sign-in works like this:

1. The browser never reaches Google. `e2e/fake-google/browser.ts` sends the redirect to Google's sign-in page straight back to the app's callback, with a made-up code.
2. The code carries the email that the test picked (`fakeCode`). So one fake serves every test and worker at the same time.
3. The server exchanges the code at Google's token endpoint. With `GOOGLE_FAKE_URL` set, the app sends that request to the fake instead (`src/lib/server/auth/google.ts`, `redirectGoogleApis`).

Better Auth 1.7 reads the user from the ID token without checking its signature, so the fake does not need to be trusted. It still signs its tokens with a test key, and serves that key at Google's JWKS path (`/oauth2/v3/certs`), in case a later version starts checking.

Playwright runs the fake on its own: `node e2e/fake-google/server.ts`, with `PORT` set.

Where: `e2e/fake-google/server.ts`, `fakeCode`; `e2e/fake-google/browser.ts`; `src/lib/server/auth/google.ts`.

## The Device remembers who is signed in

The Auth Session on a Device tells the pages that show it (Settings, the menu) who is signed in.

- Sign-in is only needed to sync. Nothing sends the Owner to a sign-in page: signed out is a normal state.
- The last known state is kept on the Device (in `localStorage`), so it shows at once, even offline. Losing signal never makes the Owner look signed out. Only the server's answer replaces it. When the server can't be reached or answers with an error, the Device keeps the last known state.
- The storage key is `fitally.session.email`. Its value is the email, or nothing when signed out. The key is older than the name "Auth Session". Do not rename it: a signed-in Device would look signed out while offline.
- When storage is off or full, the Device ignores the error. The state still holds until the app closes.

Where: `src/lib/auth/auth-session.svelte.ts`, `AUTH_SESSION_STORAGE_KEY`, `setEmail` and `refreshAuthSession` (the empty `catch` blocks and the early return on `error`). Tested in `e2e/auth-session-cache.e2e.ts`.

## Sign-in returns to Settings with Home under it

Sign-in leaves the app for Google's sign-in page. Google sends the browser back to Settings, which opens with Home under it.

Where: `src/lib/auth/auth-session.svelte.ts`, `signIn` (`callbackURL` and `errorCallbackURL`); `src/lib/navigation/navigation.ts`, `leaveAppFor`.
