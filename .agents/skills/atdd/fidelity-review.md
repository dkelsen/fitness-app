# Fidelity review

A **fidelity review** checks that a ticket's scenario tests say exactly what its approved scenarios say. A fresh subagent does it, after the scenarios pass and before `code-review`. It reviews and reports; the implementer fixes.

## Start the reviewer

Give the fresh subagent only pointers:

- the branch;
- the spec issue and the ticket's feature files;
- the SHA of the RED commit (the commit that added the failing scenario tests). If the implementer did not report it, find it with `git log --format='%h %s' -- <feature file>`.
- this file, `.agents/skills/atdd/fidelity-review.md`, as its brief.

## Checks

Read each feature file before its test code. Done when every check has a verdict for every scenario:

1. **Approved**: the feature file matches the scenarios the owner approved in the spec issue.
2. **1:1**: every scenario and step in the feature file has exactly one matching `Scenario` and step function, and the code has none that the feature file lacks.
3. **Verbatim values**: every value in a step (names, times, counts, text) appears in its step body as written. An alias built from the scenario's value (`alias('Plank')`) is allowed.
4. **Real system**: nothing in the system under test is mocked: not its modules, not the sync world's Devices, server or PGlite. Fakes stay at the edges of the system: Google sign-in (the fake Google in `e2e/fake-google/`), the network, and the clock and timers (`src/lib/testing/fake-timers.ts`).
5. **No extra assertions**: each `expect` traces to a Then step. A check the scenario does not state belongs in a lower test.
6. **Every Then asserts**: each Then step (and each And or But after it) has an `expect` that can fail. The `features` project turns off `requireAssertions`, so a Then step without one passes silently.
7. **Unchanged since RED**: `git diff <RED SHA> HEAD -- <feature files> <scenario test files>` shows no change, or each change has a reason in its commit message (`git log <RED SHA>..HEAD -- <files>`). A change to a feature file is a question for the human.

## Report

The verdict first: `OK`, or a list of findings. Each finding gives the check, the file and line, the scenario line, and the code. Under 300 words.

After the implementer fixes the findings, a fresh reviewer runs the review again.
