# Fidelity review

A **fidelity review** checks that a ticket's Scenario tests say exactly what its approved Scenarios say. A fresh subagent does it, after the Scenarios pass and before `code-review`. It reviews and reports; the implementer fixes.

## Start the reviewer

Give the fresh subagent only pointers:

- the branch;
- the spec issue and the ticket's Feature Files;
- the SHA of the RED commit (the commit that added the failing Scenario tests). If the implementer did not report it, find it with `git log --format='%h %s' -- <feature file>`.
- this file, `.agents/skills/atdd/fidelity-review.md`, as its brief.

## Checks

A UI behaviour (a swipe, a drag, a sheet that moves) is a rule, so its test in the `component` project stays a `.component.feature` Scenario (the `atdd` skill, "Write the Scenarios").

Read each Feature File before its test code. Done when every check has a verdict for every Scenario:

1. **Approved**: the Feature File matches the Scenarios the Owner approved in the spec issue (for a bug, in the Bug issue).
2. **1:1**: every step in the Feature File matches exactly one step definition in a `*.steps.ts` file, and that definition does what the step says in every Feature File that uses it.
3. **Verbatim values**: every value in a step (names, times, counts, text) reaches its step body as written, best as a `{string}` or `{int}` parameter. An alias built from the Scenario's value (`alias(world, 'Plank')`) is allowed.
4. **Real system**: nothing in the system under test is mocked: not its modules, not the sync world's Devices, server or PGlite. Fakes stay at the edges of the system: Google sign-in (the fake Google in `e2e/fake-google/`), the network, and the clock and timers (`src/lib/testing/fake-timers.ts`).
5. **No extra assertions**: each `expect` traces to a Then step. A check the Scenario does not state belongs in a lower test.
6. **Every Then asserts**: each Then step (and each And or But after it) has an `expect` that can fail. `requireAssertions` fails only a Scenario with no `expect` at all, so a single Then step without one passes silently.
7. **Unchanged since RED**: `git diff <RED SHA> HEAD -- <feature files> <steps files>` shows no change, or each change has a reason in its commit message (`git log <RED SHA>..HEAD -- <files>`). A change to a Feature File is a question for the human.

## Report

The verdict first: `OK`, or a list of findings. Each finding gives the check, the file and line, the Scenario line, and the code. Under 300 words.

After the implementer fixes the findings, a fresh reviewer runs the review again.
