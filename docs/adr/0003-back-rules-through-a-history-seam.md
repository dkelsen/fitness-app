# Back rules are tested through a history seam

Status: Accepted, 2026-12-20.

## Context

Each page has its own Back rules: where Back goes, when an open dialog closes first, and when Back leaves the app. These rules depend on the browser history. Before [#94](https://github.com/dkelsen/fitness-app/issues/94), only Playwright end-to-end (E2E) tests could check them, because the app used `history` and `location` directly. So each page needed its own E2E tests, and E2E tests are the slowest and most flaky tests we have. With hundreds of pages, that does not scale.

## Decision

- App code reaches the browser history and `location` only through `src/lib/navigation/browser-history.ts`, a **seam**: one small module that a test can replace. An ESLint rule in `eslint.config.js` fails on any other use of `history` or `location` in `src/`.
- Component tests replace the seam with a fake router, `src/lib/testing/fake-router.svelte.ts`. Each page's Back and history rules are tested there, in Chromium, with no server and no build.
- A contract test, `src/lib/navigation/browser-history.component.feature`, runs each Scenario on the real history and on the fake one. When the seam grows, the contract grows with it, so the fake stays in step with the real browser.
- E2E keeps one journey for each kind of back stack: across pages and a deep page, with a dialog open, from an Exercise page, and with the app opened at a sub-page. These journeys show that the real browser and SvelteKit agree with the seam.

## Trade-off

We give up some real-browser fidelity for speed and scale. A component test sees the fake router, not SvelteKit's router and the real history. The contract test and the E2E journeys close that gap. In return, a page's Back rules take milliseconds to test, not seconds, and the number of E2E tests does not grow with the number of pages.

## Rejected alternatives

- **All Back tests in E2E.** It has the most fidelity. But the suite grows with each page, and E2E was already the slowest CI job.
- **The real SvelteKit router in component tests.** The router needs the whole built app and its generated routes. A component test renders one page without them.
- **Patching browser globals in tests.** A browser does not let a test replace `window.location`, and a patched `history` leaks from one test into the next.

## Consequences

- A new history call goes into the seam, the fake router and the contract test, in the same change.
- Code that uses `history` or `location` directly fails lint, also in new modules.
- The fake can drift from SvelteKit in a way that the contract does not cover. The E2E Back journeys are the last check against that.
