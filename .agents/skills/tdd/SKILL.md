---
name: tdd
description: Test-driven development. Use when the user wants to build features test-first, mentions "red-green-refactor", or wants integration tests.
metadata:
  credits:
    - skill: tdd
      author: Matt Pocock
      license: MIT
      source: https://github.com/mattpocock/skills/blob/1fffdf0c54d934d4cde43044cdf7477ec5284dfd/skills/engineering/tdd/SKILL.md
---

# Test-Driven Development

TDD is the red → green loop. Every section below applies on every cycle: consult them before and during the loop, not after.

For a bug, call the Skill tool with `diagnose` first, unless `diagnose` sent you here: it proves the bug with a failing test, then finds the cause. As a subagent, if `diagnose` did not send you, report the bug to the main session instead.

When exploring the codebase, read `GLOSSARY.md` (if it exists) so test names and interface vocabulary match the project's domain language, and respect ADRs in the area you're touching.

## What a good test is

Tests verify behaviour through public interfaces, not implementation details. Code can change entirely; tests shouldn't. A good test reads like a specification: "user can checkout with valid cart" tells you exactly what capability exists, and it survives refactors because it doesn't care about internal structure.

Before you write your first test, read [tests.md](tests.md) (good and bad examples) and `docs/agents/testing.md`, if it exists (this project's test levels, helpers, fakes and commands).

**Behaviour, not structure:**

- Test through public interfaces: the module API, and components queried by role, label and text.
- Assert on what a user or caller sees. Internal state, CSS classes, test IDs and private functions stay out of assertions.
- Mock only at the edges of the system: third-party services, the network, and the clock and timers. Keep your own modules real.

**Independent tests:**

- Tests that share a database or other state use their own ids and names, and never count every record.
- Order in a test never depends on chance, such as the random order of ids made in the same millisecond.

## Test levels

Write each test at the **lowest level that sees the result**. Each level tests one thing. Level and seam are two axes: pick the level first; within that level, test at the highest seam.

This is the test pyramid: many fast tests and very few end-to-end tests.

Choose the level:

1. Can one module's API show the result? → a **module** test.
2. Does it need several real parts together, such as two clients or the server? → an **integration** test, with the parts in one process.
3. Is the result in a component or page (text, focus, a button's effect, Back)? → a **component** test.
4. Does it exist only in a real browser or build? → an **end-to-end** test. Read [e2e.md](e2e.md) first.

The first test of a ticket is its acceptance Scenario (the `atdd` skill). The loop below then adds tests at lower levels until the Scenario passes.

## Seams: where tests go

A **seam** is the public boundary you test at: the interface where you observe behaviour without reaching inside. Tests live at seams, never against internals.

**Test only at pre-agreed seams.** The approved Scenarios and the ticket are the agreed seams. Ask the human only for a new seam; a subagent reports it to the main session instead. No test is written at an unconfirmed seam.

For a new seam, ask: "What's the public interface, and which seams should we test?" Give each proposed seam a one-line note on what it catches and what it misses.

When the shape of that interface is itself in question (how deep the module is, where the seam belongs, what the interface should expose), call the Skill tool with "codebase-design" for the vocabulary.

## Anti-patterns

- **Implementation-coupled**: mocks internal collaborators, tests private methods, or verifies through a side channel (querying the database instead of using the interface). The tell: the test breaks when you refactor but behaviour hasn't changed.
- **Tautological**: the assertion recomputes the expected value the way the code does (`expect(add(a, b)).toBe(a + b)`, a snapshot derived by hand the same way, a constant asserted equal to itself), so it passes by construction and can never disagree with the code. Expected values must come from an independent source of truth: a known-good literal, a worked example, the spec.
- **Horizontal slicing**: writing all tests first, then all implementation. Bulk tests verify _imagined_ behaviour: you test the _shape_ of things rather than user-facing behaviour, the tests go insensitive to real changes, and you commit to test structure before understanding the implementation. Work in **vertical slices** instead: one test → one implementation → repeat, each test a **tracer bullet** that responds to what the last cycle taught you.

## Rules of the loop

- **Red before green.** Write the failing test first, then only enough code to pass it. Don't anticipate future tests or add speculative features.
- **One slice at a time.** One seam, one test, one minimal implementation per cycle.
- **Refactoring is not part of the loop.** It belongs to the review stage (see the `code-review` skill), not the red → green implementation cycle.
