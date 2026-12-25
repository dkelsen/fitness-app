---
name: atdd
description: Acceptance-test-driven development, the outer loop around `tdd`. Use to write a spec's business rules as Gherkin scenarios, or to write a ticket's scenario tests and show them failing before any code.
---

# Acceptance-test-driven development

ATDD is the outer loop. Each business rule becomes **Scenarios**: concrete examples in Given/When/Then form. The Owner approves them in the spec. During implementation they become executable tests that fail first; `tdd` then makes them pass; a fresh **fidelity reviewer** checks that the tests still say what the Scenarios say.

An acceptance test is not an end-to-end test. A Scenario checks a rule at the lowest level that sees its result (the test-level guide in `tdd`).

Three workflows use this skill:

- **Writing a spec** (`to-spec`): do "Write the Scenarios" and "Review the Scenarios".
- **Implementing a ticket** (`implement-spec`): do "Write the Scenario tests" and "Show them red". The fidelity review follows, in [fidelity-review.md](fidelity-review.md).
- **Fixing a bug** (`diagnose`): do all four. The Owner approves the Scenario in the Bug issue, before the Scenario tests.

Read `GLOSSARY.md` first. Scenarios use its words.

## Write the Scenarios

One **Feature File** (a Gherkin `.feature` file) per business rule and level:

- The file name is the rule ID, in kebab case: `same-name.feature`. Rules have no numbers.
- `@component` Scenarios go in a second file for the same rule, `<rule>.component.feature`, because they run in a browser. `@domain` and `@sync` Scenarios stay in `<rule>.feature`. Both files have the same `Feature:` line.
- A UI behaviour, such as a swipe, a drag or a sheet that moves, is a rule too. Every test in the browser-mode `component` project is a Scenario in a `.component.feature` file. `src/lib/components/swipe-row.component.feature` is the example.
- The `Feature:` line states the rule as one sentence.
- Each Scenario has exactly one branch tag and one level tag:

  | Branch tag   | The Scenario shows                                                |
  | ------------ | ----------------------------------------------------------------- |
  | `@nominal`   | the rule on its usual path                                        |
  | `@violation` | input that breaks the rule, and what the system does then         |
  | `@limit`     | the edge of the rule: a boundary, letter case, empty, the largest |

  The level tag (`@domain`, `@sync`, `@component`, `@browser`) comes from the test-level guide in `tdd`.

- **Concrete data**: real names, times and counts ("Plank" at 10:00:05), not "an Exercise". When one rule needs several examples of the same shape, use a `Scenario Outline` with an `Examples` table of concrete rows.
- **Declarative steps**: what the Owner does and sees, not clicks or selectors. 3–5 steps, one `When`.

`src/lib/exercises/same-name.feature` is the example to copy.

## Review the Scenarios

Before you show the Scenarios to the Owner, review each Feature File. Done when you can state, for every rule:

- **Branches**: which of `@nominal`, `@violation` and `@limit` it covers, and why any branch has no Scenario.
- **Gaps**: no rule in the spec is without a Feature File, and no step needs a value the Scenario doesn't give.
- **Coherence**: every Scenario tests only its own rule, uses glossary words, agrees with the other Scenarios, and sits at the lowest level that sees its result.

Fix what the review finds. The Owner then approves the Scenarios in the spec issue: the first human gate.

## Write the Scenario tests

Copy the approved Scenarios into the Feature File unchanged. A wording change is a question for the Owner.

The Feature File is the test. `quickpickle` runs it in a Vitest project (`vite.config.ts`): each Scenario is one Vitest test, and each Examples row is one more. Its step definitions sit next to it:

| Feature File               | Vitest project                          | Step definitions                                                            |
| -------------------------- | --------------------------------------- | --------------------------------------------------------------------------- |
| `<rule>.feature`           | `features`, in Node                     | `<rule>.steps.ts`, loaded by `src/lib/testing/steps.ts`                     |
| `<rule>.component.feature` | `component`, in Chromium (browser mode) | `<rule>.component.steps.ts`, loaded by `src/lib/testing/component-steps.ts` |

A Scenario in the wrong file fails with `Put @component Scenarios in <rule>.component.feature.` or `A <rule>.component.feature holds only @component Scenarios.`

1. Register each step with `Given`, `When` or `Then` from `quickpickle`, at the top level of the file.
2. Write the step as a Cucumber expression with a parameter for each value: `Given('two Exercises are added as {string}', (world, name) => …)`. In the TypeScript string, write `(` as `\\(` and `/` as `\\/`.
3. Keep the state of one Scenario on `world`, the first argument. Each Scenario gets a new `world`.
4. Step definitions are shared by every Feature File in the same Vitest project. One step text means one thing everywhere: reuse a step only when it does the same thing, and reword a step that would need a different body.

A Scenario fails when one of its steps has no definition (`Undefined. Implement with the following snippet`).

A Feature File with `@sync` Scenarios needs an entry in `src/lib/testing/feature-setups.ts`. The entry says which server the file uses and if its Scenarios are slow. A file with an entry gets 10 s per step and 15 s per Scenario, or 30 s and 60 s when it is slow. Other files get 3 s and 5 s. The run fails when a file with `@sync` Scenarios has no entry, and when an entry names a file that does not exist.

`src/lib/exercises/same-name.steps.ts` is the example to copy. For a component, copy `src/lib/exercises/same-name.component.steps.ts`; for pages and Back, copy `src/lib/navigation/back-stack.component.steps.ts` (the `tdd` skill, `component.md`). The first renders the component with `render` from `vitest-browser-svelte`, passes its props, fakes callbacks such as `onsave` with `vi.fn()`, and finds elements by role, label and text, never by CSS class.

Write the step bodies so the code reads like the step:

- **No comments.** The Feature File carries the Given/When/Then text. Each step body calls domain-named helpers (`addsOffline(world, 'phone', name, time)`, `bothSync(world)`). Put helpers that several rules share in `src/lib/testing/`.
- **Every Then step asserts.** A Scenario with no `expect` fails (`requireAssertions`). A single Then step without one still passes, so check each Then step.
- **Real system.** Drive the system under test through its public interface. Fake only the edges (the `tdd` skill).
- **Unique names in shared sync worlds.** Give each name a unique alias (`alias(world, 'Plank')` → `Plank 3f9a1c2e`), so tests that share a world never see each other's data. The alias is the only allowed change to a Scenario's values.
- **Every Scenario runs.** quickpickle skips or inverts Scenarios tagged `@skip`, `@todo`, `@wip`, `@fails`, `@failing` or `@should-fail`, in any letter case. `Tests kept` counts these tags as skipped tests, which only the human can allow.
- **Keep each Scenario's name and checks.** Only the human can allow a rename or a removed Then step (or an And or But step after it): ask first, because no check finds these. No check finds a Scenario replaced by a different new one in the same file, or a skip that moves to another file, so ask about those too. `Tests kept` fails when a Scenario or an Examples row is removed, and only the human can allow that, with the `tests-reduced` label.

## Show them red

Run the Scenario tests before you write any code, in every Vitest project that holds the ticket's Scenarios (`features`, and the component project for `@component` Scenarios):

```sh
pnpm vitest --run --project <project> <feature file>
```

Done when every Scenario fails for the **right reason**: a Then step fails because the system does not yet do what it says (an assertion error, or the function the rule needs does not exist yet). A step-text mismatch, a wrong path, or a Given or When that throws in setup is the wrong reason: fix the test and run again.

Commit the Feature Files and their step definitions alone, as the **RED commit** (`test(<scope>): add failing scenarios for <rule ID>`), and push it. Keep the failing run's output for your report, with the RED commit's SHA.

Then call the Skill tool with `tdd`. It adds tests at lower levels until the Scenarios pass. The Scenario tests stay as they are in the RED commit. If one must change, state the reason in that commit's message.
