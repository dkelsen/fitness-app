---
name: atdd
description: Acceptance-test-driven development, the outer loop around `tdd`. Use to write a spec's business rules as Gherkin scenarios, or to write a ticket's scenario tests and show them failing before any code.
---

# Acceptance-test-driven development

ATDD is the outer loop. Each business rule becomes **Scenarios**: concrete examples in Given/When/Then form. The Owner approves them in the spec. During implementation they become executable tests that fail first; `tdd` then makes them pass; a fresh **fidelity reviewer** checks that the tests still say what the Scenarios say.

An acceptance test is not an end-to-end test. A Scenario checks a rule at the lowest level that sees its result (the test-level guide in `tdd`).

Two workflows use this skill:

- **Writing a spec** (`to-spec`): do "Write the Scenarios" and "Review the Scenarios".
- **Implementing a ticket** (`implement-spec`): do "Write the Scenario tests" and "Show them red". The fidelity review follows, in [fidelity-review.md](fidelity-review.md).

Read `GLOSSARY.md` first. Scenarios use its words.

## Write the Scenarios

One **Feature File** (a Gherkin `.feature` file) per business rule and level:

- The file name is the rule ID, in kebab case: `same-name.feature`. Rules have no numbers.
- `@component` Scenarios go in a second file for the same rule, `<rule>.component.feature`, because they run in a browser. `@domain` and `@sync` Scenarios stay in `<rule>.feature`. Both files have the same `Feature:` line.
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

### Technical tags on the Feature line

A Feature File with `@sync` Scenarios needs exactly one server tag on the line above `Feature:`. These tags are for the test set-up only. They are not part of the Scenarios the Owner approves, and they never go on a Scenario. A Scenario still has only its branch tag and its level tag.

| Feature tag               | The test set-up                                                                     |
| ------------------------- | ----------------------------------------------------------------------------------- |
| `@shared-server`          | One server for the whole file, started before the first Scenario                    |
| `@shared-exercise-server` | The same, for the Exercise steps (`src/lib/testing/exercise-world.ts`)              |
| `@shared-auth-server`     | The same, for the sign-in steps (`src/lib/server/auth/auth.steps.ts`)               |
| `@server-per-scenario`    | A new server before each Scenario                                                   |
| `@own-server`             | Each Scenario starts its own server in its steps, such as `Given a new server`      |
| `@slow`                   | 30 s per step and 60 s per Scenario, for Scenarios that move thousands of changes   |

Use `@server-per-scenario` or `@own-server` when the Scenarios reset or restore the log, or use fixed ids. These two tags give 10 s per step and 15 s per Scenario, because each Scenario starts a server. Other Scenarios get 3 s per step and 5 s per Scenario. A file with `@sync` Scenarios and no server tag fails with `Give a Feature File with @sync Scenarios one of these tags on its Feature line`.

`src/lib/exercises/same-name.steps.ts` is the example to copy. For a component, copy `src/lib/exercises/same-name.component.steps.ts`: it renders the component with `render` from `vitest-browser-svelte`, passes its props, fakes callbacks such as `onsave` with `vi.fn()`, and finds elements by role, label and text, never by CSS class.

Write the step bodies so the code reads like the step:

- **No comments.** The Feature File carries the Given/When/Then text. Each step body calls domain-named helpers (`addsOffline(world, 'phone', name, time)`, `bothSync(world)`). Put helpers that several rules share in `src/lib/testing/`.
- **Every Then step asserts.** A Scenario with no `expect` fails (`requireAssertions`). A single Then step without one still passes, so check each Then step.
- **Real system.** Drive the system under test through its public interface. Fake only the edges (the `tdd` skill).
- **Unique names in shared sync worlds.** Give each name a unique alias (`alias(world, 'Plank')` → `Plank 3f9a1c2e`), so tests that share a world never see each other's data. The alias is the only allowed change to a Scenario's values.
- **Every Scenario runs.** quickpickle skips or inverts Scenarios tagged `@skip`, `@todo`, `@wip`, `@fails`, `@failing` or `@should-fail`, in any letter case. `Tests kept` counts these tags as skipped tests, which only the human can allow.
- **Keep each Scenario's name and checks.** `Tests kept` fails when a Scenario loses a Then step, or an And or But step after a Then. It also fails when a Scenario is renamed or removed. Only the human can allow this, with the `tests-reduced` label.

## Show them red

Run the Scenario tests before you write any code, in every Vitest project that holds the ticket's Scenarios (`features`, and the component project for `@component` Scenarios):

```sh
pnpm vitest --run --project <project> <feature file>
```

Done when every Scenario fails for the **right reason**: a Then step fails because the system does not yet do what it says (an assertion error, or the function the rule needs does not exist yet). A step-text mismatch, a wrong path, or a Given or When that throws in setup is the wrong reason: fix the test and run again.

Commit the Feature Files and their step definitions alone, as the **RED commit** (`test(<scope>): add failing scenarios for <rule ID>`), and push it. Keep the failing run's output for your report, with the RED commit's SHA.

Then call the Skill tool with `tdd`. It adds tests at lower levels until the Scenarios pass. The Scenario tests stay as they are in the RED commit. If one must change, state the reason in that commit's message.
