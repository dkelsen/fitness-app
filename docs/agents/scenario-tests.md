# Scenario tests

## Feature Files

- `@component` Scenarios go in a second file for the same rule, `<rule>.component.feature`, because they run in a browser. `@domain` and `@sync` Scenarios stay in `<rule>.feature`. Both files have the same `Feature:` line.
- The browser-mode `component` project runs two kinds of test. The `atdd` skill, "State the intent", says which is which:
  - a Scenario, in `<rule>.component.feature`;
  - a look or motion test, a plain test in `<rule>.component.test.ts` next to it ([component-tests.md](component-tests.md#plain-tests)).
- `src/lib/exercises/discard-changes.component.feature` and `discard-changes.component.test.ts` are the example.

## Step definitions

`quickpickle` runs the Feature Files in Vitest (`vite.config.ts`): each Scenario is one test, and each Examples row is one more. Import `Given`, `When` and `Then` from it. Step definitions sit next to the Feature File:

| Feature File               | Vitest project                          | Step definitions                                                            |
| -------------------------- | --------------------------------------- | --------------------------------------------------------------------------- |
| `<rule>.feature`           | `features`, in Node                     | `<rule>.steps.ts`, loaded by `src/lib/testing/steps.ts`                     |
| `<rule>.component.feature` | `component`, in Chromium (browser mode) | `<rule>.component.steps.ts`, loaded by `src/lib/testing/component-steps.ts` |

Run them with `pnpm vitest --run --project <project> <feature file>`.

A Feature File with `@sync` Scenarios needs an entry in `src/lib/testing/feature-setups.ts`. The entry says which server the file uses and if its Scenarios are slow. A file with an entry gets 10 s per step and 15 s per Scenario, or 30 s and 60 s when it is slow. Other files get 3 s and 5 s. The run fails when an entry is missing or names no file, and when a Scenario is in the wrong file.

Before you write a component Scenario test, read [component-tests.md](component-tests.md).

Examples to copy:

- `src/lib/exercises/same-name.feature` and `same-name.steps.ts`.
- For a component, `src/lib/exercises/same-name.component.steps.ts`. It renders with `render` from `vitest-browser-svelte`, and fakes callbacks such as `onsave` with `vi.fn()`.
- For pages and Back, `src/lib/navigation/back-stack.component.steps.ts`.

Put helpers that several rules share in `src/lib/testing/`. Name them for the domain: `addsOffline(world, 'phone', name, time)`, `bothSync(world)`.

In a shared sync world, alias each name: `alias(world, 'Plank')` → `Plank 3f9a1c2e`.

## What the checks find

- A Scenario with no `expect` fails (`requireAssertions`).
- quickpickle skips or inverts Scenarios tagged `@skip`, `@todo`, `@wip`, `@fails`, `@failing` or `@should-fail`, in any letter case. `Tests kept` counts them as skipped.
- `Tests kept` fails when a Scenario or an Examples row is removed. Only the human can allow that, with an approving review in GitHub ([checks.md](checks.md#tests-kept)).
- `pnpm lint:steps`, part of `pnpm lint`, fails when a step definition matches no step in any Feature File of its Vitest project. Delete the definition.
