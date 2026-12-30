---
name: atdd
description: Acceptance-test-driven development, the outer loop around `tdd`. Use to write a spec's business rules as Gherkin scenarios, or to write a ticket's scenario tests and show them failing before any code.
---

# Acceptance-test-driven development

ATDD is the outer loop. Each business rule becomes **Scenarios**: concrete examples in Given/When/Then form. The user approves them in the spec. During implementation they become executable tests that fail first; `tdd` then makes them pass; a fresh **fidelity reviewer** checks that the tests still say what the Scenarios say.

An acceptance test is not an end-to-end test. A Scenario checks a rule at the lowest level that sees its result (the test-level guide in `tdd`).

Three workflows use this skill:

- **Writing a spec** (`to-spec`): do "Write the Scenarios" and "Review the Scenarios".
- **Implementing a ticket** (`implement-spec`): do "Write the Scenario tests" and "Show them red". The fidelity review follows, in [fidelity-review.md](fidelity-review.md).
- **Fixing a bug** (`diagnose`): do all four. The user approves the Scenario in the Bug issue, before the Scenario tests.

Read `GLOSSARY.md` first: Scenarios use its words. Read `docs/agents/scenario-tests.md`, if it exists, for this project's Feature File layout, test runner and examples to copy.

## Write the Scenarios

One **Feature File** (a Gherkin `.feature` file) per business rule and level:

- The file name is the rule ID, in kebab case: `same-name.feature`. Rules have no numbers.
- A Scenario states behaviour: what the user needs. Looks (colour, size, position, motion) get no Scenario. Sort each one with "State the intent".
- The `Feature:` line states the rule as one sentence.
- Each Scenario has exactly one branch tag and one level tag:

  | Branch tag   | The Scenario shows                                                |
  | ------------ | ----------------------------------------------------------------- |
  | `@nominal`   | the rule on its usual path                                        |
  | `@violation` | input that breaks the rule, and what the system does then         |
  | `@limit`     | the edge of the rule: a boundary, letter case, empty, the largest |

  The level tag comes from the test-level guide in `tdd`, with the tag names in `docs/agents/testing.md`, if it exists.

- **Concrete data**: real names, times and counts ("Blue mug" at 10:00:05), not "a product". When one rule needs several examples of the same shape, use a `Scenario Outline` with an `Examples` table of concrete rows.
- **Declarative steps**: what the user does and sees, not clicks or selectors. 3–5 steps, one `When`.

### State the intent

Ask of each Scenario: **"Would this still be true if we redesigned the screen?"**

1. **Intent in UI words** ("taps ✕ on the edit sheet"): say it in domain words ("tries to leave without saving"). The step body still drives the real UI.
2. **The interaction is the rule** (keyboard, Back, swipe, drag, focus, accessibility): it is a Scenario. Say what the user needs from it.
3. **Look and motion** (colour, size, position, font, durations, curves): no Scenario. The `design-review` skill judges new looks. Write a plain component test only for a measurable rule in `DESIGN.md`, an accessibility limit (contrast, 48 px touch targets), or a guard against a regression that happened. An existing look or motion Scenario moves to a plain test with the same name and assertions.

A Scenario that mixes intent with look or motion splits in two. The original moves to a plain test with its name and every assertion. A new intent Scenario covers only behaviour that the original asserted.

## Review the Scenarios

Before you show the Scenarios to the user, review each Feature File. Done when you can state, for every rule:

- **Branches**: which of `@nominal`, `@violation` and `@limit` it covers, and why any branch has no Scenario.
- **Gaps**: no rule in the spec is without a Feature File, and no step needs a value the Scenario doesn't give.
- **Coherence**: every Scenario tests only its own rule, uses glossary words, agrees with the other Scenarios, and sits at the lowest level that sees its result.

Fix what the review finds. The user then approves the Scenarios in the spec issue: the first human gate.

## Write the Scenario tests

Copy the approved Scenarios into the Feature File unchanged. A wording change is a question for the user. So is a Scenario that the approved spec lacks: ask before the RED commit, don't add it.

1. Register each step with `Given`, `When` or `Then`, at the top level of the file.
2. Write the step as a Cucumber expression with a parameter for each value: `Given('two products are added as {string}', (world, name) => …)`. In the TypeScript string, write `(` as `\\(` and `/` as `\\/`.
3. Keep the state of one Scenario on `world`, the first argument. Each Scenario gets a new `world`.
4. Step definitions are shared by every Feature File in the same test project. One step text means one thing everywhere: reword a step that would need a different body.

Write the step bodies so the code reads like the step:

- **No comments.** The Feature File carries the Given/When/Then text. Each step body calls domain-named helpers.
- **Every Then step asserts.** A runner can pass a Then step with no `expect`, so check each one.
- **Real system.** Drive the system under test through its public interface. Fake only the edges (the `tdd` skill).
- **Unique names in shared state.** Tests that share a database or server give each name a unique alias. The alias is the only allowed change to a Scenario's values.
- **Every Scenario runs.** Only the human can allow a tag that skips or inverts a Scenario.
- **Keep each Scenario's name and checks.** Only the human can allow a rename, a removed Scenario or Examples row, or a removed Then step (or an And or But step after it). Ask first. Ask too before you replace a Scenario with a different one in the same file, or move a skip to another file: no check finds these.

## Show them red

Run the Scenario tests before you write any code, in every test project that holds the ticket's Scenarios.

Done when every Scenario fails for the **right reason**: a Then step fails because the system does not yet do what it says (an assertion error, or the function the rule needs does not exist yet). A step-text mismatch, a wrong path, or a Given or When that throws in setup is the wrong reason: fix the test and run again.

Commit the Feature Files and their step definitions alone, as the **RED commit** (`test(<scope>): add failing scenarios for <rule ID>`), and push it. Keep the failing run's output for your report, with the RED commit's SHA.

Then load the skill `tdd`. It adds tests at lower levels until the Scenarios pass. The Scenario tests stay as they are in the RED commit. If one must change, state the reason in that commit's message.
