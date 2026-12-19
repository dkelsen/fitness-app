# When to write an end-to-end (Playwright) test

End-to-end tests cost the most. Each one builds and starts the app, runs a real browser, and takes seconds to minutes. They are also **flaky**: they fail more often for reasons that are not bugs (timing, network, browser), and a flaky test teaches everyone to ignore red. So write one only for:

- behaviour that exists only in a real browser or build: offline use, the service worker, the PWA update, the sign-in redirect and cookies, browser history and Back, the production build starting;
- one **wiring journey** per spec (a user-facing feature), not per feature file: it proves that the real app wires up what the lower tests cover, and checks nothing they already check;
- a critical journey where a failure costs a lot, such as lost data or the owner locked out.

UI details (text, a button's state, an error message) are component tests (`@component`), never end-to-end tests. Before you add an end-to-end test, check that no lower test covers the same rule.
