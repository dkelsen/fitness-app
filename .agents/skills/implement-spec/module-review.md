# Module review

A **module review** checks the design of a ticket's diff: the depth of its modules, the place of its seams, and what leaks through its interfaces. A fresh subagent does it, after the ticket's tests pass and before `code-review`. It reviews and reports; the implementer fixes.

The `design-review` skill is a different review: it checks UI. This one checks modules only.

## Start the reviewer

Give the fresh subagent only pointers:

- the branch, and the integration branch it is based on;
- the ticket issue;
- this file, `.agents/skills/implement-spec/module-review.md`, as its brief.

For a bug (the `diagnose` skill), the integration branch is `origin/main` and the ticket issue is the Bug issue.

## Checks

First call the Skill tool with `codebase-design` and read its `DEEPENING.md`. Use their words (module, interface, depth, seam, adapter, leverage, locality) in every finding. Read `GLOSSARY.md` and the ADRs in the area the diff touches.

The scope is the ticket's diff: `git diff <integration branch>...HEAD`. Report a problem in code the diff does not touch only when the diff makes it worse.

Done when every check has a verdict for every module the diff adds or changes:

1. **Depth**: the interface is small for the behaviour behind it. Apply the deletion test: a new module whose deletion would make no complexity reappear in its callers is a pass-through.
2. **Seams**: each new seam has two adapters (typically production and test). A seam with one adapter is only indirection. The interface does not expose an internal seam only for its tests.
3. **Leakage**: a caller needs no fact about the implementation that the interface does not state: storage shape, internal types, call order, error modes. A caller that reaches past the interface (for example, into the Device store's tables or the sync log) is a finding.
4. **Locality**: each rule and each piece of knowledge lives in one module. The diff does not copy a rule into several callers.
5. **Test surface**: the tests cross the module's interface, as callers do. A test that reaches past the interface is a finding. Removing a test is a question for the human (`Tests kept`).

A finding that needs a new seam, or a change to an interface the ticket or the Scenarios agreed, is a question for the human. Mark it so.

## Report

The verdict first: `OK`, or a list of findings. Each finding gives the check, the file and line, the problem in `codebase-design` words, and a suggested change. Under 300 words.

After the implementer fixes the findings, a fresh reviewer runs the review again.
