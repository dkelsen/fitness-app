# Test levels and the end-to-end budget

Status: Accepted, 2026-12-20.

## Context

The codebase will grow to hundreds of thousands of lines, and maybe millions. End-to-end (E2E) tests are the slowest and most flaky tests we have: each one builds the app, starts a server and drives a real browser. In December 2026 the 129 Playwright tests in `e2e/` were the longest CI job, and many of them repeated checks that faster tests already make ([#91](https://github.com/dkelsen/fitness-app/issues/91), [#94](https://github.com/dkelsen/fitness-app/issues/94)). A one-time prune does not last. Without a rule and a check, the suite grows back.

Established sources agree:

- Push each test as far down the pyramid as it can go, and keep E2E tests to a bare minimum, because they cost much to keep up ([Ham Vocke, "The Practical Test Pyramid", martinfowler.com, 2018](https://martinfowler.com/articles/practical-test-pyramid.html)).
- Sort tests by what they need, not by name: a small test runs in one process, a medium test may use several processes on one machine, and only a large test may use other machines and outside systems ([Google Testing Blog, "Test Sizes", 2010](https://testing.googleblog.com/2010/12/test-sizes.html)).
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

1. one journey per spec that proves the pages, the server and the database work together. A journey gets one test, never a second one;
2. the service worker or offline use;
3. the sign-in redirects and cookies;
4. one Back journey for each kind of back stack. The Back rules of each page go in component tests, through the fake router;
5. the production build.

Any other check goes at a lower level. Each spec has at most one E2E test of its journey, not one per `.feature` file. It proves the wiring once and checks nothing that a lower test already checks.

**The budget.** `e2e/budget.json` gives the number of E2E tests allowed in each spec file. `pnpm lint:e2e` (`scripts/check-e2e-budget.ts`) counts the tests with `playwright test --list` over all projects, and counts a test that runs in several projects once and fails when:

- a file has more tests than its budget, or a new spec file is not in the budget;
- a file has fewer tests than its budget. `pnpm lint:e2e --prune` lowers the budget, so it never stays loose.

`e2e/budget.json` and the script are sensitive files (`scripts/sensitive-files.txt`). So a PR that adds an E2E test merges only after the owner approves it. Each new E2E test is a visible decision, and the reason must meet the admission rule.

## Why this shape

- **Count from `--list`, not from the source text.** A loop can make many tests from one `test(` call. `--list` counts what Playwright runs, in every project, and takes about one second without a build or a browser.
- **One count per file, not one total.** A diff of the budget shows which journey grew. A total lets one file grow while another shrinks.
- **A ratchet, like the comment ban.** The same shape as `comments-baseline.json` is one less thing to learn.
- **Inside `pnpm lint`.** It runs in the existing "Type check, lint and unit tests" job. No new CI job.

## Rejected alternatives

- **A list of allowed spec files only.** It stops new files, but not new tests in a file we keep.
- **A rule in the docs only.** Agents and people add tests under time pressure. Without a check the rule erodes.
- **A label to allow growth, like `tests-reduced`.** Owner approval of sensitive files already does this, and it already exists.

## Consequences

- All spec files share one budget file, so two PRs that change E2E tests can conflict in it. To resolve the conflict, take the larger number for each file, then run `pnpm lint:e2e --prune`. It sets each file to the tests that exist. If both PRs added tests to the same file, the file is still over budget, and the owner raises it.
- Moving or deleting E2E tests also lowers the budget, and the owner approves that change. Deleting tests also needs the `tests-reduced` label.
- [#94](https://github.com/dkelsen/fitness-app/issues/94) moved the checks that broke the admission rule to lower levels, or deleted them when a lower test already made them. The budget went from 129 tests to 29. It goes up only with the owner's approval.
- App code reaches the browser history and `location` only through `src/lib/navigation/browser-history.ts`, a **seam** (a boundary that a test can replace). ESLint fails on any other use. The component tests replace the seam with a fake router, and `src/lib/navigation/browser-history.component.feature` checks that the fake acts like the real history. So Back rules are cheap to test, and E2E needs only one journey for each kind of back stack.
