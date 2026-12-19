# Research: acceptance scenarios, test levels and E2E tests (#93)

Research for step 2 of #91. Written 19 December 2026. The owner decided the main points on the same day. This file records the decisions, the sources behind them, the facts checked for the chosen tools, and a proposed body for #93.

## Decisions

| #   | Topic                    | Decision                                                                                                                                                                                                                                                       |
| --- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Where scenarios live     | First in the spec issue, for review. During implementation they become executable `.feature` files in the repo, one per business rule. Tool: `@amiceli/vitest-cucumber` for Vitest levels; `playwright-bdd` for browser scenarios if needed.                   |
| 2   | Test level               | The lowest level that can see the result: `@domain`, `@sync`, `@component` or `@browser`. Plus one Playwright journey per feature that proves the wiring.                                                                                                      |
| 3   | Skills                   | A new `atdd` skill for the outer loop. `tdd` stays the inner loop. Every skill we change (`tdd`, `to-spec`, `to-tickets`, `implement-spec`, and `code-review` if changed) is removed from `skills-lock.json`, so an upstream update can't overwrite our edits. |
| 4   | E2E tests                | Written guidance only: no count check and no label. `code-review` checks each new E2E test against the guidance.                                                                                                                                               |
| 5   | Tags                     | One branch tag (`@nominal`, `@violation` or `@limit`) and one level tag per scenario.                                                                                                                                                                          |
| 6   | Rule IDs                 | No rule numbers. The `.feature` file name is the rule ID.                                                                                                                                                                                                      |
| 7   | Existing tests           | Rename and convert them now, in #93. The owner adds `tests-reduced` where a PR needs it.                                                                                                                                                                       |
| 8   | Component tests          | Set up in #93, not #94: Vitest browser mode with `vitest-browser-svelte`. The owner approves the `vite.config.ts` change.                                                                                                                                      |
| 9   | Fidelity review          | Runs as its own fresh subagent.                                                                                                                                                                                                                                |
| 10  | `docs/agents/verify.md`  | Keep the rules for every change: evidence, test conflicts, tests kept, mutation testing, sync-world rules, timers, no internet. Move the test-level and E2E guidance into the `tdd` skill (`atdd` uses it). Leave one pointer line.                            |
| 11  | Behaviour, not structure | Test through public interfaces: the module API, the sync world, and components queried by role and text. Don't assert on internal state, CSS classes or private functions. Mock only at the edges of the system.                                               |

**Terms**

| Term                  | Meaning in this file                                                                                                          |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Acceptance test       | A test that shows a business rule works, in the words of the spec. It says _what_ the system does, not _where_ the test runs. |
| End-to-end (E2E) test | A test through the whole built app in a real browser: Playwright here. Fowler calls it a "broad-stack test".                  |
| Test level            | Where a test runs: `@domain`, `@sync`, `@component` or `@browser` (section 3).                                                |
| Scenario              | One example of a rule: Given (start state), When (one action), Then (visible result), with real values.                       |
| Feature file          | A `.feature` file in Gherkin, the plain-text Given/When/Then format of Cucumber. Here: one file per business rule.            |
| Step definition       | The code that runs one Given, When or Then line.                                                                              |
| Seam                  | The public interface a test drives (the `tdd` skill's term).                                                                  |

---

## 1. Acceptance test is not end-to-end test

The owner's view holds. Most primary sources separate _what_ an acceptance test checks (a business rule) from _how far down the stack_ it runs. GOOS and, in part, Farley lean toward running acceptance tests through the whole system.

| Source                                                             | What it says                                                                                                                                                                                                                                                                                                                | Can most acceptance tests run below the UI?                                                           |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Fowler, _The Practical Test Pyramid_                               | "there's technically no need to write acceptance tests at the highest level of your test pyramid." "Push your tests as far down the test pyramid as you can." [1]                                                                                                                                                           | Yes                                                                                                   |
| Fowler, _SubcutaneousTest_                                         | A test that "operates just under the UI of an application". Caveat: it misses logic that lives in the UI. [2]                                                                                                                                                                                                               | Yes, with the caveat                                                                                  |
| Fowler, _TestPyramid_                                              | UI tests are "brittle, expensive to write, and time consuming to run". When a high-level test finds a bug, reproduce it with a unit test first. [3]                                                                                                                                                                         | Yes                                                                                                   |
| Kent Beck, _Test Desiderata_                                       | Tests should be "Behavioral" ("sensitive to changes in the behavior of the code under test"), "Structure-insensitive" ("should not change their result if the structure of the code changes"), "Fast" and "Deterministic". The properties trade off against each other. [4]                                                 | Yes: fast and deterministic favour low levels; behavioural favours public interfaces                  |
| Kent C. Dodds, _Write tests_ and _Testing Trophy_                  | Quotes Guillermo Rauch: "Write tests. Not too many. Mostly integration." Integration tests "strike a great balance on the trade-offs between confidence and speed/expense". The trophy is about return: "'return' is 'confidence' and 'investment' is 'time.'" [5][6]                                                       | Yes: most tests at integration level, few E2E                                                         |
| Testing Library                                                    | "The more your tests resemble the way your software is used, the more confidence they can give you." Query by role first: "your top preference for just about everything"; test IDs last, because "the user cannot see (or hear) these". [7][8]                                                                             | Yes: component tests that query by role and text                                                      |
| Farley (InfoQ report of his talk)                                  | Acceptance tests say "_what_ the system needs to do rather than _how_", in a domain-specific language (DSL). One test in domain terms "is a viable specification for both channels of communication". Isolation is system-level, functional (each test makes its own data) and temporal (the test layer aliases names). [9] | Partly: the test must not depend on the UI, but Farley runs it at the boundary of the deployed system |
| Farley, four-layer model (tests → DSL → protocol drivers → system) | Only the protocol driver knows how to talk to the system; add one per channel. Secondary sources only; Farley's slides could not be read. [10]                                                                                                                                                                              | Yes: a lower-level driver can run the same tests                                                      |
| Adzic, _Specification by Example_                                  | Practices "Don't check business logic through the user interface" and "Automate below the skin of the application". Seen in the table of contents only. [11]                                                                                                                                                                | Yes                                                                                                   |
| Cockburn, _Hexagonal Architecture_                                 | The app can be "driven by users, programs, automated test or batch scripts". A test harness is an adapter on the same port as the GUI. [12]                                                                                                                                                                                 | Yes                                                                                                   |
| Cucumber docs                                                      | Step definitions are "the glue to the actual code". Scenarios "describe the intended behaviour of the system, not the implementation". [13][14]                                                                                                                                                                             | Neutral: nothing requires the UI                                                                      |
| Freeman & Pryce, _GOOS_                                            | Start each feature with a failing acceptance test, end to end where possible, from a "walking skeleton" that is built, deployed and tested end to end. Not checked against the book text (the publisher page refused access). [15]                                                                                          | No: the main counter-view                                                                             |
| mpiton/agentic-atdd                                                | Level tags `@use-case` (pure domain), `@e2e` (real adapters: database, HTTP) and `@ui`. Its worked example has no `@ui` scenario. [16]                                                                                                                                                                                      | Yes                                                                                                   |
| addyosmani/agent-skills, TDD skill                                 | About 80 % unit, 15 % integration, 5 % E2E. E2E only for critical flows: "limit these to critical paths". [17]                                                                                                                                                                                                              | Yes                                                                                                   |
| Google, _Software Engineering at Google_, ch. 11                   | Size (resources) and scope (code covered) differ; a broad-scope test can be small. About 80 % / 15 % / 5 %. Many E2E tests on few lower ones is the "ice cream cone" antipattern. [18]                                                                                                                                      | Yes                                                                                                   |

**Where they disagree, and what that means here**

- Pyramid (Fowler, Google, addyosmani) puts most tests at unit level. The trophy (Dodds) puts most at integration level. Both agree that E2E tests should be few.
- GOOS and Farley want the acceptance test at the real system boundary. `sync-world.ts` is close to that: real Devices (the real store on IndexedDB), the real sync handler, real Better Auth with a fake Google, and real Postgres (PGlite), in one process. It skips only the UI and the HTTP transport. One wiring journey per feature in Playwright covers the rest (decision 2).
- Fowler's caveat stays: `@sync` cannot see logic in Svelte components. That is the job of `@component`.

**Today in this repo**: about 437 Vitest tests and 124 Playwright tests, so about 22 % E2E, against the 5 % that Google and addyosmani suggest. Some rules are tested twice: `e2e/same-name.e2e.ts` repeats the two-Device test that `same-name-two-devices.test.ts` runs in 2.6 s.

---

## 2. Scenarios as executable feature files

**What the sources recommend**

- One feature file per rule; Gherkin has a `Rule` keyword for "one business rule" [13][16].
- Concrete data, not placeholders [16]. 3–5 steps per scenario [13]. Declarative, not a list of clicks [14]. A Scenario Outline with Examples when one rule needs several examples [13].
- A scenario review before code (branches, gaps, enough examples), and a fidelity review after the test (each step maps to code, values used as written, the system not mocked, no extra assertions) [19][20].
- playwright-bdd states the goal for agents: "review only feature files and let automated guards control the rest." [21]

**Facts checked for `@amiceli/vitest-cucumber`** (version 8.0.1, needs Vitest `^5.0.0`; the repo has 5.1.2) [22][23]

- Tests stay normal `.test.ts` files: `loadFeature('…feature')`, then `describeFeature(feature, ({ Scenario }) => …)`. No Vitest config change is needed.
- Each `Scenario` is a Vitest `describe`, and each step is a Vitest `test`.
- It fails when the code does not match the feature file: a missing Scenario or Scenario Outline, a wrong scenario title, a missing step ("**When I run my unit tests was not called**"), a wrong step type, or missing Outline variables.
- It supports `Rule`, `Background`, Scenario Outline, tags, data tables and `.skip` / `.only`.
- Tags filter scenarios with `includeTags` / `excludeTags` per feature, in a global setup, or with `VITEST_INCLUDE_TAGS` / `VITEST_EXCLUDE_TAGS`. **By default it skips every scenario tagged `@ignore`.**
- It can generate a test file from a feature file: `npx @amiceli/vitest-cucumber --feature <file> --spec <file>`.

**Facts checked for `playwright-bdd`** (version 10.0.0, needs `@playwright/test >= 1.53`; the repo has 1.65.2) [21][24]

- It turns feature files into normal Playwright tests (`bddgen`), so traces, retries and projects work as before.
- `missingSteps` defaults to `'fail-on-gen'`: a step with no definition fails the run.

**Risks to close in the pilot**

| Risk                                                                                                                                                                                                                       | Fix                                                                                                                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scripts/check-tests-kept.sh` counts only `it(` and `test(` calls in `*.test.ts`. A test converted to `Scenario(` looks like a deleted test, and later scenario deletions are not seen. It does not read `.feature` files. | Extend the check: count `Scenario:` and `Scenario Outline:` lines and Examples rows in `.feature` files, and `Then(` steps as assertions. Count `@ignore` tags and `Scenario.skip` as skips. |
| `@ignore` silently skips a scenario.                                                                                                                                                                                       | The extended check treats a new `@ignore` as a skipped test.                                                                                                                                 |
| Stryker incremental mode tracks changed source and test files, not `.feature` files.                                                                                                                                       | In the pilot, run `pnpm test:mutation --force` on the converted rule and compare the score and killed mutants with the old tests.                                                            |
| A browser-mode Vitest project may not run under Stryker's Vitest runner.                                                                                                                                                   | Not checked. Keep Stryker on the `server` project only; confirm in the component-test PR.                                                                                                    |
| Shared sync worlds need unique names, but scenarios use exact values.                                                                                                                                                      | Farley's "temporal isolation" [9]: step definitions alias names (`alias('Plank')` → "Plank 3f9a1c2e"). The fidelity review accepts aliases.                                                  |

The repo bans code comments (`CODING_STANDARDS.md`). That is no longer a problem: the Given/When/Then text lives in the feature file, not in comments.

**Where the files go**

- Vitest levels: `src/lib/<module>/<rule>.feature`, next to `src/lib/<module>/<rule>.test.ts`.
- `@component` scenarios of the same rule: `src/lib/<module>/<rule>.svelte.test.ts` loads the same feature file with `includeTags: ['component']`; the `.test.ts` file uses `excludeTags: ['component']`.
- `@browser` scenarios: journeys, not rules. They stay in `e2e/`. #94 decides if journeys become feature files with `playwright-bdd`.

---

## 3. Test levels

| Tag          | Runs in                                               | Use it for                                                                                            | Example today                         |
| ------------ | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `@domain`    | Vitest, one Device store on fake-indexeddb, no server | Rules inside one module: validation, numbering, search, counts                                        | `same-name.test.ts`, `search.test.ts` |
| `@sync`      | Vitest, `src/lib/testing/sync-world.ts`               | Rules across Devices or the server: sync, conflicts, safety rules, the allow-list, backup and restore | `same-name-two-devices.test.ts`       |
| `@component` | Vitest browser mode, `vitest-browser-svelte`          | Logic in a Svelte component: sheet states, error text, what Save does                                 | none yet                              |
| `@browser`   | Playwright on the production build                    | Only what section 5 allows                                                                            | `pwa.e2e.ts`, `sign-in.e2e.ts`        |

**Choosing the level** (for the `tdd` skill):

1. Can one module's API show the result? → `@domain`.
2. Does it need two Devices, the server or sign-in? → `@sync`.
3. Is the result in a component (text, focus, a button's effect)? → `@component`.
4. Does it exist only in a real browser or build? → `@browser`.

**Facts checked for `vitest-browser-svelte`** (version 3.1.0; peers `svelte ^5` and `vitest ^4 || ^5`; the repo has Svelte 5.60.2 and Vitest 5.1.2) [25]

- It renders Svelte components in Vitest browser mode and "follows `testing-library` principles": it gives locators such as `getByRole` and `expect.element`, which retries.
- It needs a browser provider such as `@vitest/browser-playwright` (version 5.1.2, matches Vitest) and a `browser` block in `vite.config.ts`.
- `vite.config.ts` already leaves `src/**/*.svelte.{test,spec}.{js,ts}` out of the `server` project, so a second `client` project can own those files.

**Behaviour, not structure** (decision 11, for the `tdd` skill). Beck: tests should be "Structure-insensitive" [4]. Testing Library: resemble "the way your software is used" and query by role [7][8]. addyosmani: "Test State, Not Interactions" and use real implementations before fakes and mocks [17].

- Test through public interfaces: the module API, the sync world, and components queried by role, label and text.
- Don't assert on internal state, CSS classes, test IDs or private functions.
- Mock only at the edges of the system (Google sign-in, the network, the clock). Use fakes already in the repo: `e2e/fake-google/`, `src/lib/testing/fake-timers.ts`.

---

## 4. Skills

**Sources**: agentic-atdd has many small skills and two human gates (spec and final PR); its `red-cycle` leaves "the red/green/refactor philosophy" to mattpocock's `tdd` [16][26]. addyosmani lets a subagent write the test "without knowledge of the fix" [17]. Claude Code's guide: give the agent "a check to run", and put rules that can't have exceptions in hooks and CI [27].

**Plan** (decision 3)

| Skill            | Change                                                                                                                                                                                                                                             |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `atdd` (new)     | The outer loop: write a rule's scenarios (format, tags, concrete data), the scenario review, the feature file and step definitions, a failing run for the right reason, then hand over to `tdd`. Starts the fidelity reviewer as a fresh subagent. |
| `tdd`            | Gets the test-level guide, the E2E guidance (section 5) and "behaviour, not structure", moved from `verify.md`. One line: the first test of a ticket is its acceptance scenario.                                                                   |
| `to-spec`        | Template gets an "Acceptance scenarios" section in Gherkin, one `Rule` per business rule, made with `atdd`. The owner approves the scenarios.                                                                                                      |
| `to-tickets`     | One ticket per rule, or per group of small rules. Each ticket lists its scenarios.                                                                                                                                                                 |
| `implement-spec` | Each implementer uses `atdd`, then `tdd`. After green, a fresh fidelity reviewer.                                                                                                                                                                  |
| `code-review`    | Checks each new E2E test against section 5, and each changed scenario test against its feature file.                                                                                                                                               |

Remove `tdd`, `to-spec`, `to-tickets`, `implement-spec` and `code-review` from `skills-lock.json` in the same PR that edits them. Today all five are listed there, from `mattpocock/skills`.

**Fidelity reviewer** (decision 9), after agentic-atdd's `review-fidelity` and `verify-acceptance` [20][28]:

- Reads the feature file before the test code.
- Each step maps to one step definition; the values are the values in the feature file (aliases allowed).
- The system under test is not mocked. No assertion the scenario does not state.
- The scenario's test did not change after its failing run without a stated reason.
- Verdict: OK, or a list of findings.

---

## 5. E2E guidance (for the `tdd` skill)

Decision 4: guidance only. `code-review` checks it.

```markdown
### When to write an end-to-end (Playwright) test

End-to-end tests cost the most. Each one builds and starts the app, runs a real browser, and takes seconds to minutes. They also fail more often for reasons that are not bugs (timing, network, browser), and a flaky test teaches everyone to ignore red. So use them only for:

- behaviour that exists only in a real browser or build: offline use, the service worker, the PWA update, the sign-in redirect and cookies, browser history and Back, the production build starting;
- one journey per feature that proves the real app wires up what the lower tests cover;
- a critical journey where a failure costs a lot, such as losing data or locking the owner out.

Never use an end-to-end test for UI details, such as text, a button's state or an error message. Those are component tests. Before you add one, check that no lower test covers the same rule.
```

Pointer line for `docs/agents/verify.md`:

```markdown
- Choose the test level, and when to write an end-to-end test, with the `tdd` skill.
```

---

## 6. The loop that guides agents

| Need                                   | Source                                                                          | In the repo now                                      | After #93                                        |
| -------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------ |
| A spec that a machine can check        | "Tests ARE the specification" [17]; feature files as the reviewed artefact [21] | Acceptance criteria as prose (#59)                   | Feature files that fail when code does not match |
| Human review where it pays most        | Two gates: spec and final PR [16]                                               | Owner reviews the spec and test names                | Owner approves the scenarios                     |
| Fast, deterministic feedback           | "Fast", "Deterministic" [4]; mostly small tests [17][18]                        | Stop hook runs types and unit tests                  | Most rules at `@domain` / `@sync`, in seconds    |
| Clear failures                         | "Specific: if a test fails, the cause of the failure should be obvious" [4]     | `toEqual` on whole visible states                    | Failures name the scenario and the step          |
| Tests that agents can't quietly weaken | Flag deleted, skipped or loosened tests [28]                                    | `Tests kept` check, owner-only `tests-reduced` label | Check also counts scenarios and `@ignore`        |
| A check on test quality                | Mutation testing                                                                | Stryker with a ratchet                               | More rules in Vitest, so Stryker sees them       |
| An independent look                    | Verify "blind to the tests" [28]                                                | A fresh reviewer subagent                            | A fresh fidelity reviewer                        |

**The loop**

1. `wayfinder` and `grilling` → `to-spec` with `atdd`: rules and scenarios with tags.
2. **The owner approves the scenarios.**
3. `to-tickets`: one ticket per rule.
4. `implement-spec`, per ticket: `atdd` writes the feature file and step definitions; the run fails for the right reason.
5. `tdd`: red → green at lower seams until the scenarios pass.
6. A fresh fidelity reviewer, then `code-review`.
7. Checks: the Stop hook; CI with types, unit, component, `Tests kept`, mutation and E2E.
8. **The owner** reads the feature files in the PR and uses the app.

---

## 7. Worked example: the same-name rule

**`src/lib/exercises/same-name.feature`**

```gherkin
Feature: The same name shows "Name (2)" on the later Exercise

  @nominal @sync
  Scenario: Both Devices add "Plank" offline
    Given the phone adds "Plank" offline at 10:00:00
    And the laptop adds "Plank" offline at 10:00:05
    When both Devices sync
    Then both Devices show "Plank" and "Plank (2)"
    And "Plank (2)" is the one the laptop added

  @nominal @sync
  Scenario: Renaming one removes the "(2)"
    Given both Devices show "Plank" and "Plank (2)"
    When the laptop renames "Plank (2)" to "Weighted Plank"
    And both Devices sync
    Then both Devices show "Plank" and "Weighted Plank"

  @limit @domain
  Scenario Outline: The same name in any case gets "(2)"
    Given a Device has "Plank"
    When "<name>" is added
    Then the list shows "Plank" and "<shown>"

    Examples:
      | name  | shown     |
      | plank | plank (2) |
      | Plank | Plank (2) |

  @violation @component
  Scenario: Save during a name clash saves nothing
    Given "Plank" and "Plank (2)" exist
    When the Owner opens the edit sheet of "Plank (2)"
    And presses Save
    Then the sheet stays open with "Another Exercise already has this name. Names must be unique."
    And "Plank (2)" is still shown in the list
```

**Files**

```text
src/lib/exercises/
  same-name.feature          the rule
  same-name.test.ts          @domain and @sync scenarios (excludeTags: component)
  same-name.svelte.test.ts   @component scenarios (includeTags: component)
e2e/same-name.e2e.ts         covered lower; #94 moves or deletes it
```

**`same-name.test.ts`, first scenario** (step definitions are the DSL; no comments)

```ts
const feature = await loadFeature('src/lib/exercises/same-name.feature');

describeFeature(
	feature,
	({ Scenario }) => {
		Scenario('Both Devices add "Plank" offline', ({ Given, And, When, Then }) => {
			const plank = alias('Plank');
			let phone: TestDevice, laptop: TestDevice, later: string;
			Given('the phone adds "Plank" offline at 10:00:00', async () => {
				phone = await deviceAt('10:00:00');
				await phone.addsOffline(plank);
			});
			And('the laptop adds "Plank" offline at 10:00:05', async () => {
				laptop = await deviceAt('10:00:05');
				later = await laptop.addsOffline(plank);
			});
			When('both Devices sync', () => syncAll(phone, laptop));
			Then('both Devices show "Plank" and "Plank (2)"', async () => {
				expect(await phone.shownNames()).toEqual([plank, `${plank} (2)`]);
				expect(await laptop.shownNames()).toEqual([plank, `${plank} (2)`]);
			});
			And('"Plank (2)" is the one the laptop added', async () => {
				expect(await laptop.nameOf(later)).toBe(`${plank} (2)`);
			});
		});
	},
	{ excludeTags: ['component'] }
);
```

**#59 is not a bug.** Save stays enabled during a clash, but `submit()` in `src/lib/exercises/ExerciseDialog.svelte` calls `draftProblem()` (`src/lib/exercises/exercises.ts`), which returns `NAME_TAKEN` and stops the save. The module also rejects the edit (`exercises.test.ts`). The gap: no test presses Save in the sheet during a clash and checks that nothing is saved. The `@violation @component` scenario above closes it.

---

## 8. Proposed #93 body (for the owner to copy; not posted)

```markdown
Step 2 of #91. See #91 for why. Research and sources: `docs/research/atdd-acceptance-scenarios.md`.

## Why

Agents build what the tests say. Today the rules are prose in the spec, and 22 % of the tests are slow Playwright tests. We want rules as executable scenarios that the owner reviews once, that run fast, and that agents can't quietly weaken.

An acceptance test is not an end-to-end test. A scenario checks a business rule at the lowest level that can see its result.

## Decisions

1. **Scenarios.** Written in the spec issue for review. Then one executable `.feature` file per business rule in the repo, next to its tests. The file name is the rule ID. Tool: `@amiceli/vitest-cucumber`; `playwright-bdd` only if browser scenarios need it.
2. **Tags.** One branch tag (`@nominal`, `@violation`, `@limit`) and one level tag (`@domain`, `@sync`, `@component`, `@browser`) per scenario.
3. **Level.** The lowest level that sees the result, plus one Playwright journey per feature.
4. **Component tests.** Vitest browser mode with `vitest-browser-svelte`, set up here.
5. **Behaviour, not structure.** Test through public interfaces (module API, sync world, components by role and text). No assertions on internal state, CSS classes or private functions. Mock only at the edges.
6. **E2E tests.** Guidance in the `tdd` skill; `code-review` checks new ones. Only for browser-only behaviour, one wiring journey per feature, and costly critical journeys. Never for UI details.
7. **Skills.** New `atdd` skill (outer loop); `tdd` stays the inner loop. Changed skills leave `skills-lock.json`. The fidelity review is a fresh subagent.
8. **`verify.md`.** Keeps the rules for every change; test-level and E2E guidance move to `tdd`, with one pointer line.

## Tasks

Each step is one PR, in this order.

- [ ] **1. Pilot one rule.** Add `@amiceli/vitest-cucumber`. Convert the same-name rule to `same-name.feature` with its `@domain` and `@sync` scenarios. Extend `scripts/check-tests-kept.sh` to count scenarios and Examples rows in `.feature` files and treat `@ignore` and `Scenario.skip` as skips. Prove that `Tests kept` fails when a scenario is removed, and that `pnpm test:mutation --force` gives the same or a better result than the old tests.
- [ ] **2. Component tests.** Add a `client` Vitest project in browser mode with `vitest-browser-svelte` and `@vitest/browser-playwright` (owner approves `vite.config.ts`), and run it in CI. Keep Stryker on the `server` project. First scenario: "Save during a name clash saves nothing" (`@violation @component`).
- [ ] **3. Skills and docs.** Add the `atdd` skill and the fidelity reviewer. Edit `tdd`, `to-spec`, `to-tickets`, `implement-spec` and `code-review`, and remove them from `skills-lock.json`. Move the test-level and E2E guidance from `docs/agents/verify.md` to `tdd`, with one pointer line.
- [ ] **4. Convert the Exercise rules.** One feature file per rule in `src/lib/exercises/`; rename and convert the tests. The owner adds `tests-reduced` if a count drops.
- [ ] **5. Convert the sync rules.** The same for `src/lib/sync/` and `src/lib/server/`.

## Done when

- Every business rule in `src/lib/exercises/`, `src/lib/sync/` and `src/lib/server/` has a `.feature` file whose scenarios all run.
- `Tests kept` sees scenarios; the mutation score is at or above `break`.
- Component tests run in CI.
- The skills and `verify.md` describe one loop: spec → scenarios (owner approves) → failing scenarios → `tdd` → fidelity review → checks.
- #94 can prune the E2E suite against the new guidance.
```

### Proposed follow-up sub-issue of #91

```markdown
Title: More agent feedback loops: design review per ticket and bug diagnosis

After #93. Tests check behaviour; they don't check design, and bug fixes have no fixed method yet.

- [ ] **Design review per ticket.** After green, `implement-spec` starts a fresh subagent with the `codebase-design` vocabulary to review the ticket's diff (module depth, seams, leakage), before `code-review`.
- [ ] **Bug diagnosis.** Add a `diagnose` skill: reproduce the bug as a failing scenario or test first ("Prove-It", addyosmani TDD skill), then find the cause, then fix. Look at mattpocock's `diagnose` skill first.

Done when both are in the skills and used on one real ticket.
```

---

## Open questions

1. **Journeys as feature files.** Should #94 turn the kept Playwright journeys into feature files with `playwright-bdd`, or keep them as plain Playwright tests?
2. **Stryker and browser mode.** Not checked: whether Stryker's Vitest runner can ignore the browser project. Task 2 confirms it.

---

## Sources

1. Ham Vocke, _The Practical Test Pyramid_ — https://martinfowler.com/articles/practical-test-pyramid.html
2. Martin Fowler, _SubcutaneousTest_ — https://martinfowler.com/bliki/SubcutaneousTest.html
3. Martin Fowler, _TestPyramid_ — https://martinfowler.com/bliki/TestPyramid.html (also _BroadStackTest_: https://martinfowler.com/bliki/BroadStackTest.html; _GivenWhenThen_: https://martinfowler.com/bliki/GivenWhenThen.html)
4. Kent Beck, _Test Desiderata_ — https://testdesiderata.com/
5. Kent C. Dodds, _Write tests. Not too many. Mostly integration._ — https://kentcdodds.com/blog/write-tests
6. Kent C. Dodds, _The Testing Trophy and Testing Classifications_ — https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications
7. Testing Library, _Guiding Principles_ — https://testing-library.com/docs/guiding-principles/
8. Testing Library, _About Queries_ (priority) — https://testing-library.com/docs/queries/about/
9. InfoQ, _Acceptance Testing for Continuous Delivery_ (report of Dave Farley's talk, 2017) — https://www.infoq.com/news/2017/04/acceptance-testing-delivery
10. Four-layer model, secondary: https://shiftmag.dev/ports-adapters-meets-acceptance-testing-one-test-suite-for-every-entry-point-13823/ and https://quii.gitbook.io/learn-go-with-tests/testing-fundamentals/scaling-acceptance-tests. Farley's slides (https://edinburgh.bcs.org/events/2015/acceptance_testing_for_continuous_delivery.pdf) could not be read as text.
11. Gojko Adzic, _Specification by Example_, table of contents — https://studfile.net/preview/5850885/ and https://www.oreilly.com/library/view/specification-by-example/9781617290084/
12. Alistair Cockburn, _Hexagonal Architecture_ — https://alistair.cockburn.us/hexagonal-architecture/
13. Cucumber, _Gherkin reference_ — https://cucumber.io/docs/gherkin/reference/ (and _Step organization_: https://cucumber.io/docs/gherkin/step-organization/; tags: https://cucumber.io/docs/cucumber/api/)
14. Cucumber, _Writing better Gherkin_ — https://cucumber.io/docs/bdd/better-gherkin/
15. Freeman & Pryce, _Growing Object-Oriented Software, Guided by Tests_ — https://www.oreilly.com/library/view/growing-object-oriented-software/9780321574442/ (login wall; claims from the chapter list and summaries)
16. mpiton/agentic-atdd, `README.md`, `skills/spec/spec-generate/SKILL.md`, `examples/cart-checkout/*.feature` — https://github.com/mpiton/agentic-atdd
17. addyosmani/agent-skills, `skills/test-driven-development/SKILL.md` — https://github.com/addyosmani/agent-skills/blob/main/skills/test-driven-development/SKILL.md
18. Titus Winters et al., _Software Engineering at Google_, ch. 11 — https://abseil.io/resources/swe-book/html/ch11.html
19. mpiton/agentic-atdd, `skills/spec/spec-review/SKILL.md`
20. mpiton/agentic-atdd, `skills/execute/review-fidelity/SKILL.md`
21. vitalets/playwright-bdd, `README.md` — https://github.com/vitalets/playwright-bdd
22. amiceli/vitest-cucumber, `README.md` — https://github.com/amiceli/vitest-cucumber
23. vitest-cucumber docs: configuration, tags, Rule, skip/only — https://github.com/amiceli/vitest-cucumber-docs/tree/main/src/content/docs (`get-started/configuration.mdx`, `features/gherkin-tags.mdx`, `features/rule.mdx`, `features/skip-only.mdx`)
24. playwright-bdd docs, `missingSteps` option — https://github.com/vitalets/playwright-bdd/blob/main/docs/configuration/options.md
25. vitest-community/vitest-browser-svelte, `README.md` — https://github.com/vitest-community/vitest-browser-svelte; versions and peers from `npm view`
26. mpiton/agentic-atdd, `skills/execute/red-cycle/SKILL.md`
27. Claude Code docs, _Best practices_ — https://code.claude.com/docs/en/best-practices
28. mpiton/agentic-atdd, `skills/execute/verify-acceptance/SKILL.md`
