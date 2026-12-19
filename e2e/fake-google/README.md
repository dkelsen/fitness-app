# Fake Google

The tests sign in through this fake Google, so no test reaches the real Google or the internet.

1. In the browser, `pickGoogleAccount` (`browser.ts`) sends the redirect to Google's sign-in page straight back to the app's callback, with a made-up code. Every other request to Google fails.
2. The code carries the email that the test picked (`fakeCode`), so one fake serves every test and worker at the same time.
3. The server exchanges the code at Google's token endpoint. With `GOOGLE_FAKE_URL` set, the app sends that request to the fake (`server.ts`) instead. A production build ignores `GOOGLE_FAKE_URL`.

Better Auth 1.7 reads the user from the ID token without checking its signature. The fake signs its tokens anyway, with a test key that it serves at Google's JWKS path (`/oauth2/v3/certs`), in case a later version starts to check.

`signInOverHttp` (`server.ts`) signs in over HTTP without a browser. The end-to-end setup and the unit tests use it, so both sign in the same way.

Playwright starts the fake on its own: `node e2e/fake-google/server.ts`, with `PORT` set.
