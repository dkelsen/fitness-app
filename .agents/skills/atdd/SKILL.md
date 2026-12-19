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

One **Feature File** (a Gherkin `.feature` file) per business rule:

- The file name is the rule ID, in kebab case: `same-name.feature`. Rules have no numbers.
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

The tests use `@amiceli/vitest-cucumber` and run in the `features` Vitest project. `vite.config.ts` gives its file pattern. The test file sits next to the Feature File and binds code to it:

1. `loadFeature('<path>.feature')`.
2. `describeFeature(feature, ({ Scenario, ScenarioOutline }) => …)`, with one `Scenario` per Scenario and one step function per step. Titles and step text are copied exactly: the tool fails when a Scenario or step in the Feature File has no matching code.
3. Levels that run in other Vitest projects load the same Feature File and filter with `includeTags` / `excludeTags`.

The test for `src/lib/exercises/same-name.feature` is the example to copy.

Write the step bodies so the code reads like the step:

- **No comments.** The Feature File carries the Given/When/Then text. Each step body calls domain-named helpers (`phone.addsOffline(plank)`, `syncAll(phone, laptop)`). Put helpers that several rules share in `src/lib/testing/`.
- **Every Then step asserts.** The `features` project turns off `requireAssertions`, so a Then step without `expect` passes silently.
- **Real system.** Drive the system under test through its public interface. Fake only the edges (the `tdd` skill).
- **Unique names in shared sync worlds.** Give each name a unique alias (`alias('Plank')` → `Plank 3f9a1c2e`), so tests that share a world never see each other's data. The alias is the only allowed change to a Scenario's values.
- **Every Scenario runs.** `@ignore` and `Scenario.skip` count as skipped tests, which only the human can allow.

## Show them red

Run the Scenario tests before you write any code, in every Vitest project that holds the ticket's Scenarios (`features`, and the component project for `@component` Scenarios):

```sh
pnpm vitest --run --project <project> <test file>
```

Done when every Scenario fails for the **right reason**: a Then step fails because the system does not yet do what it says (an assertion error, or the function the rule needs does not exist yet). A step-text mismatch, a wrong path, or a Given or When that throws in setup is the wrong reason: fix the test and run again.

Commit the Feature Files and Scenario tests alone, as the **RED commit** (`test(<scope>): add failing scenarios for <rule ID>`), and push it. Keep the failing run's output for your report, with the RED commit's SHA.

Then call the Skill tool with `tdd`. It adds tests at lower levels until the Scenarios pass. The Scenario tests stay as they are in the RED commit. If one must change, state the reason in that commit's message.
