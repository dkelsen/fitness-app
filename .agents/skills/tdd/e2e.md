# When to write an end-to-end (Playwright) test

End-to-end tests cost the most. Each one builds and starts the app, runs a real browser, and takes seconds to minutes. They are also **flaky**: they fail more often for reasons that are not bugs (timing, network, browser), and a flaky test teaches everyone to ignore red.

## Admission rules

A test goes in `e2e/` only if it needs wiring that no faster level can give. It meets at least one of these rules:

1. **Journey**: one journey per spec that proves the pages, the server and the database work together. A journey gets one test, never a second one, and it checks nothing that a lower test already checks.
2. **Offline**: the service worker, offline use or the PWA update.
3. **Sign-in**: the sign-in redirects and cookies.
4. **Back stack**: a Back journey that checks what only a real browser shows: SvelteKit's router or shallow routing on the real history, or the app opened cold at a deep URL. Each page's Back rules are component tests, through the fake router ([component.md](component.md)).
5. **Build**: the production build starts and serves the app.

UI details (text, a button's state, an error message, a style you can measure) are component tests (`@component`), never end-to-end tests. Before you add an end-to-end test, check that no lower test covers the same rule.

## In the PR

For each end-to-end test that you add or change, name in the PR body the admission rule it meets and why no faster level can show it. A reviewer blocks a test that names none (the `code-review` skill).
