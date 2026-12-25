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

TDD is the red → green loop. This skill is the reference that makes that loop produce tests worth keeping: what a good test is, where tests go, the anti-patterns, and the rules of the loop. Every section applies on every cycle: consult them before and during the loop, not after.

For a bug, call the Skill tool with `diagnose` first, unless `diagnose` sent you here: it proves the bug with a failing test, then finds the cause. As a subagent, if `diagnose` did not send you, report the bug to the main session instead.

When exploring the codebase, read `GLOSSARY.md` (if it exists) so test names and interface vocabulary match the project's domain language, and respect ADRs in the area you're touching.

## What a good test is

Tests verify behaviour through public interfaces, not implementation details. Code can change entirely; tests shouldn't. A good test reads like a specification: "a new Exercise was not saved" tells you exactly what capability exists, and it survives refactors because it doesn't care about internal structure.

Read [tests.md](tests.md) before you write your first test: good and bad examples from this repo.

**Behaviour, not structure.** In this repo:

- Test through public interfaces: the module API, the sync world (`src/lib/testing/sync-world.ts`), and components queried by role, label and text.
- Assert on what a user or caller sees. Internal state, CSS classes, test IDs and private functions stay out of assertions.
- Mock only at the edges of the system: Google sign-in (the fake Google in `e2e/fake-google/`), the network, and the clock and timers. The sync world runs real Devices, the real server and PGlite in one process: keep them real. No test reaches the internet or a real Google account.
- Pass timers from `src/lib/testing/fake-timers.ts` as an option. Don't use `vi.useFakeTimers()` for timers: PGlite and fake-indexeddb need the real ones. To fake only the date, use `vi.useFakeTimers({ toFake: ['Date'] })`.

**Independent tests:**

- Tests that share a sync world or the end-to-end database use their own ids and names, and never count every record. A test that resets the log or counts its pages makes its own world.
- Order in a test never depends on chance, such as the random order of ids made in the same millisecond.

## Test levels

Write each test at the **lowest level that sees the result**. Each level tests one thing. Level and seam are two axes: pick the level first; within that level, test at the highest seam.

This is the test pyramid: many fast tests and very few end-to-end tests ([Vocke, "The Practical Test Pyramid"](https://martinfowler.com/articles/practical-test-pyramid.html); [Wacker, "Just Say No to More End-to-End Tests"](https://testing.googleblog.com/2015/04/just-say-no-to-more-end-to-end-tests.html)). The suite must stay fast as the codebase grows to millions of lines.

| Tag          | Runs in                                                  | Use it for                                                                            |
| ------------ | -------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `@domain`    | Vitest, one Device store on fake-indexeddb, no server    | Rules inside one module: validation, numbering, search, counts                        |
| `@sync`      | Vitest, `src/lib/testing/sync-world.ts`                  | Rules across Devices or the server: sync, conflicts, safety rules, backup and restore |
| `@component` | Vitest browser mode: see [component.md](component.md)    | Logic in a Svelte component or page: sheet states, error text, each page's Back rules |
| `@browser`   | Playwright on the production build: see [e2e.md](e2e.md) | Only behaviour that exists in a real browser or build, and one E2E test per spec      |

Choose the level:

1. Can one module's API show the result? → `@domain`.
2. Does it need two Devices, the server or sign-in? → `@sync`.
3. Is the result in a component or page (text, focus, a button's effect, Back)? → `@component`. Read [component.md](component.md) first.
4. Does it exist only in a real browser or build? → `@browser`. Read [e2e.md](e2e.md) first.

The first test of a ticket is its acceptance Scenario (the `atdd` skill). The loop below then adds tests at lower levels until the Scenario passes.

## Seams: where tests go

A **seam** is the public boundary you test at: the interface where you observe behaviour without reaching inside. Tests live at seams, never against internals.

**Test only at pre-agreed seams.** The approved Scenarios and the ticket are the agreed seams. Ask the human only for a new seam; a subagent reports it to the main session instead. No test is written at an unconfirmed seam. You can't test everything, so agreeing the seams up front is how testing effort lands on the critical paths and complex logic instead of every edge case.

For a new seam, ask: "What's the public interface, and which seams should we test?" Give each proposed seam a one-line note on what it catches and what it misses.

When the shape of that interface is itself in question (how deep the module is, where the seam belongs, what the interface should expose), call the Skill tool with "codebase-design" for the vocabulary. It is the shared source of the module, interface, depth, seam, adapter, leverage and locality terms, and it is a reference to consult, not a session to run.

## Anti-patterns

- **Implementation-coupled**: mocks internal collaborators, tests private methods, or verifies through a side channel (querying the database instead of using the interface). The tell: the test breaks when you refactor but behaviour hasn't changed.
- **Tautological**: the assertion recomputes the expected value the way the code does (`expect(add(a, b)).toBe(a + b)`, a snapshot derived by hand the same way, a constant asserted equal to itself), so it passes by construction and can never disagree with the code. Expected values must come from an independent source of truth: a known-good literal, a worked example, the spec.
- **Horizontal slicing**: writing all tests first, then all implementation. Bulk tests verify _imagined_ behaviour: you test the _shape_ of things rather than user-facing behaviour, the tests go insensitive to real changes, and you commit to test structure before understanding the implementation. Work in **vertical slices** instead: one test → one implementation → repeat, each test a **tracer bullet** that responds to what the last cycle taught you.

## Rules of the loop

- **Red before green.** Write the failing test first, then only enough code to pass it. Don't anticipate future tests or add speculative features.
- **One slice at a time.** One seam, one test, one minimal implementation per cycle.
- **Refactoring is not part of the loop.** It belongs to the review stage (see the `code-review` skill), not the red → green implementation cycle.
