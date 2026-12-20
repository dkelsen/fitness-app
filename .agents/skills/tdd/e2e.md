# When to write an end-to-end (Playwright) test

End-to-end tests cost the most. Each one builds and starts the app, runs a real browser, and takes seconds to minutes. They are also **flaky**: they fail more often for reasons that are not bugs (timing, network, browser), and a flaky test teaches everyone to ignore red.

A test goes in `e2e/` only if it meets the admission rule in `docs/adr/0003-test-levels.md`: it needs wiring that no faster level can give. Read the ADR before you add or move an end-to-end test. In short:

- behaviour that exists only in a real browser or build: offline use, the service worker, the PWA update, the sign-in redirect and cookies, one Back journey for each kind of back stack, the production build starting;
- one E2E test per spec, not per `.feature` file: it proves that the real app wires up what the lower tests cover, and checks nothing they already check.

UI details (text, a button's state, an error message, a style you can measure) and each page's Back rules are component tests (`@component`), never end-to-end tests. Before you add an end-to-end test, check that no lower test covers the same rule.

`pnpm lint:e2e` fails when a spec file has more tests than `e2e/budget.json` allows. Only the owner raises the budget: in the PR, say which part of the admission rule the new test needs. When you move or delete end-to-end tests, run `pnpm lint:e2e --prune` to lower the budget.
