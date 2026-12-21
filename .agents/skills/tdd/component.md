# Component tests

A component test renders real Svelte pages and components in Chromium (Vitest browser mode, the `component` project in `vite.config.ts`). `src/lib/testing/component-steps.ts` sets up every Scenario. It fakes only the router and the browser history.

## Pages and the router

- `$app/state`, `$app/navigation` and `#lib/navigation/browser-history.js` are mocked with `src/lib/testing/fake-router.svelte.ts`. Its history stack has `goto`, `back`, `openAppFromElsewhere` and `hasLeftTheApp`, so a test can check each page's Back rules.
- To test more than one page, render `src/lib/testing/RoutedPages.svelte` with a map from path to page. It shows the page for the current fake URL. `src/lib/navigation/back-stack.component.steps.ts` is the example to copy.
- App code reaches `history` and `location` only through `src/lib/navigation/browser-history.ts`, the **seam**. ESLint fails on any other use. When the app needs a new history call, add it to the seam and to the fake router.
- Don't patch `history` or `location` in a test. A browser does not let a test replace `window.location`, and a patched `history` leaks from one test into the next. Use the seam and the fake router.
- `src/lib/navigation/browser-history.component.feature` is the **contract**: each Scenario runs on the real history and on the fake one. Each time the seam grows, add a Scenario there, so the fake keeps acting like the real history.

## A fresh start for each Scenario

The shared `Before` and `After` hooks in `component-steps.ts` reset the router, the kept drafts and the Device store, and delete the database. When you add module state that lives across renders, export a `reset*` function and call it in `resetScenarioState` there. Otherwise one Scenario leaks into the next.

## Motion

Scenarios run with reduced motion, so animations end at once. Tag a Scenario `@motion` when it checks an animation; it then runs with full motion.

## Shared helpers

Reuse these before you write a new one:

| File                                        | Gives                                                                     |
| ------------------------------------------- | ------------------------------------------------------------------------- |
| `src/lib/testing/measure.ts`                | Boxes, heights, colours and frame waits, for style rules you can measure  |
| `src/lib/testing/contrast.ts`               | WCAG contrast of text and boundaries, and the least ratios (4.5:1, 3:1)   |
| `src/lib/testing/exercise-screens.ts`       | Add an Exercise to the Device and find it, with aliased names             |
| `src/lib/testing/common.component.steps.ts` | Steps that many Feature Files share, such as "the menu is closed"    |
| `vite.config.ts`, `browser.commands`        | Browser commands that run in Node: the fake auth server, drag, motion     |
