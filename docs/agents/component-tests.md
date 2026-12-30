# Component tests

A component test renders real Svelte pages and components in Chromium (Vitest browser mode, the `component` project in `vite.config.ts`). `src/lib/testing/component-steps.ts` sets up every Scenario and plain test. It fakes only the router and the browser history.

## Plain tests

A look or motion test (the `atdd` skill says when to write one) is a Vitest `it` in `<name>.component.test.ts`, with the name of the Feature File next to it. It gets the same fakes and fresh start as a Scenario.

- A test that checks an animation calls `useFullMotion()` from `src/lib/testing/full-motion.ts` first.
- Step definitions and plain tests share screen helpers in `src/lib/testing/<screen>-screen.ts`. `exercise-page-screen.ts` is the example. Import a helper from there, never from a steps file.
- To move a Scenario here, give the test the Scenario's exact name, so that `Tests kept` counts it ([checks.md](checks.md#tests-kept)). For each Examples row, write one `it` named `<Scenario Outline name> | <cell> | <cell> |`, as a literal string, in quote marks that the name does not contain. `it.each` is not counted.

## Pages and the router

- `$app/state`, `$app/navigation` and `#lib/navigation/browser-history.js` are mocked with `src/lib/testing/fake-router.svelte.ts`. Its history stack has `goto`, `back`, `openAppFromElsewhere` and `hasLeftTheApp`, so a test can check each page's Back rules.
- To test more than one page, render `src/lib/testing/RoutedPages.svelte` with a map from path to page. It shows the page for the current fake URL. `src/lib/navigation/back-stack.component.steps.ts` is the example to copy.
- App code reaches `history` and `location` only through `src/lib/navigation/browser-history.ts`, the **seam**. ESLint fails on any other use. When the app needs a new history call, add it to the seam and to the fake router.
- Don't patch `history` or `location` in a test. A browser does not let a test replace `window.location`, and a patched `history` leaks from one test into the next. Use the seam and the fake router.
- `src/lib/navigation/browser-history.component.feature` is the **contract**: each Scenario runs on the real history and on the fake one. Each time the seam grows, add a Scenario there, so the fake keeps acting like the real history.

## A fresh start for each test

The shared hooks in `component-steps.ts` reset the router, the kept drafts and the Device store, and delete the database. When you add module state that lives across renders, export a `reset*` function and call it in `resetScenarioState` there. Otherwise one test leaks into the next.

## Motion

Scenarios run with reduced motion, so animations end at once. Tag a Scenario `@motion` when its behaviour needs a running animation, such as a tap during a page change; it then runs with full motion.

## Shared helpers

Reuse these before you write a new one:

| File                                        | Gives                                                                   |
| ------------------------------------------- | ----------------------------------------------------------------------- |
| `src/lib/testing/measure.ts`                | Boxes, heights, colours and frame waits, for plain tests of looks       |
| `src/lib/testing/contrast.ts`               | WCAG contrast of text and boundaries, and the least ratios (4.5:1, 3:1) |
| `src/lib/testing/exercise-screens.ts`       | Add an Exercise to the Device and find it, with aliased names           |
| `src/lib/testing/common.component.steps.ts` | Steps that many Feature Files share, such as "the menu is closed"       |
| `vite.config.ts`, `browser.commands`        | Browser commands that run in Node: the fake auth server, drag, motion   |
