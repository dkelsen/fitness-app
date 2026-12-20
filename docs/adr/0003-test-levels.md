# Test levels and the end-to-end budget

Status: Accepted, 2026-12-20.

## Context

The codebase will grow to hundreds of thousands of lines, and maybe millions. End-to-end (E2E) tests are the slowest and most flaky tests we have: each one builds the app, starts a server and drives a real browser. In December 2026 the 129 Playwright tests in `e2e/` were the longest CI job, and many of them repeated checks that faster tests already make ([#91](https://github.com/dkelsen/fitness-app/issues/91), [#94](https://github.com/dkelsen/fitness-app/issues/94)). A one-time prune does not last. Without a rule and a check, the suite grows back.

Established sources agree:

- Push each test as far down the pyramid as it can go, and keep E2E tests to a bare minimum, because they cost much to keep up ([Ham Vocke, "The Practical Test Pyramid", martinfowler.com, 2018](https://martinfowler.com/articles/practical-test-pyramid.html)).
- Sort tests by what they need, not by name: a small test runs in one process, a large test may use many processes and the network ([Google Testing Blog, "Test Sizes", 2010](https://testing.googleblog.com/2010/12/test-sizes.html)).
- Most tests should be unit tests, fewer integration tests and very few E2E tests, about 70/20/10, because the E2E feedback loop is slow and its failures are hard to trace ([Mike Wacker, "Just Say No to More End-to-End Tests", Google Testing Blog, 2015](https://testing.googleblog.com/2015/04/just-say-no-to-more-end-to-end-tests.html)).

## Decision

We have four test levels. Each behaviour is tested at the lowest level that can show it.

| Level               | Runs in                                                                                     | Use it for                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Unit                | Vitest in Node                                                                              | One module's rules: validation, numbering, search, counts                  |
| In-process scenario | Vitest with `src/lib/testing/sync-world.ts`: real Devices, server and PGlite in one process | Rules across Devices or the server: sync, conflicts, backup and restore    |
| Component           | Vitest browser mode, one Svelte component in Chromium                                       | What one screen shows and does: text, states, focus, styles we can measure |
| E2E                 | Playwright on the production build, with the real server                                    | Only wiring that no faster level can give                                  |

The tag for each level and how to choose one are in the `tdd` skill.

**Admission rule for E2E.** A test goes in `e2e/` only if it needs at least one of these:

1. the real server and a real browser together, across pages;
2. the service worker or offline use;
3. the sign-in redirects and cookies;
4. browser history across pages;
5. the production build.

Any other check goes at a lower level. An E2E test proves the wiring once and checks nothing that a lower test already checks.

**The budget.** `e2e/budget.json` gives the number of E2E tests allowed in each spec file. `pnpm lint:e2e` (`scripts/check-e2e-budget.ts`) counts the tests with `playwright test --list` and fails when:

- a file has more tests than its budget, or a new spec file is not in the budget;
- a file has fewer tests than its budget. `pnpm lint:e2e --prune` lowers the budget, so it never stays loose.

`e2e/budget.json` and the script are sensitive files (`scripts/sensitive-files.txt`). So a PR that adds an E2E test merges only after the owner approves it. Each new E2E test is a visible decision, and the reason must meet the admission rule.

## Why this shape

- **Count from `--list`, not from the source text.** A loop can make many tests from one `test(` call. `--list` counts what Playwright runs, and takes about one second without a build or a browser.
- **One count per file, not one total.** A diff of the budget shows which journey grew. A total lets one file grow while another shrinks.
- **A ratchet, like the comment ban.** The same shape as `comments-baseline.json` is one less thing to learn.
- **Inside `pnpm lint`.** It runs in the existing "Type check, lint and unit tests" job. No new CI job.

## Rejected alternatives

- **A list of allowed spec files only.** It stops new files, but not new tests in a file we keep.
- **A rule in the docs only.** Agents and people add tests under time pressure. Without a check the rule erodes.
- **A label to allow growth, like `tests-reduced`.** Owner approval of sensitive files already does this, and it already exists.

## Consequences

- Moving or deleting E2E tests also lowers the budget, and the owner approves that change. Deleting tests also needs the `tests-reduced` label.
- Some checks now in `e2e/` break the admission rule. [#94](https://github.com/dkelsen/fitness-app/issues/94) moves them down. The budget starts at the 129 tests of December 2026. It goes up only with the owner's approval.
