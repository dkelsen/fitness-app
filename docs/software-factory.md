# The software factory

The "software factory" is how FitAlly gets built. One human, the **Owner**, decides what to build and approves the result. AI agents (Claude Code) do the rest: they plan, write the tests and the code, and review each other. Automatic checks catch what the agents get wrong, and nothing reaches production unless the checks pass and the Owner merges.

This doc is about the process, not the app's code. For the app, see [README.md](../README.md).

## Contents

1. [The whole flow in one picture](#the-whole-flow-in-one-picture)
2. [Who is involved](#who-is-involved)
3. [The skills, step by step](#the-skills-step-by-step)
4. [The build loop](#the-build-loop)
5. [Where a test goes](#where-a-test-goes)
6. [What stops a bad change](#what-stops-a-bad-change)
7. [What the Owner does](#what-the-owner-does)
8. [Branches](#branches)

## The whole flow in one picture

Work moves from an idea to production in four stages. The colour shows who does each step.

A few terms first:

- **Scenario**: one concrete example of a business rule, in Given/When/Then form. It later runs as a test.
- **Subagent**: a separate agent session that the main session starts for one task. It starts with an empty context and reports back.
- **Fidelity review**: a fresh subagent checks that the tests still say exactly what the approved Scenarios say.
- **Module review**: a fresh subagent checks the design of a ticket's code: how deep its modules are, where its seams are, and what leaks through its interfaces.
- **CI** (continuous integration): the checks that GitHub Actions runs on each push.

```mermaid
flowchart TB
    subgraph plan [1. Plan]
        direction LR
        idea([Idea]) --> big{Too big or<br/>unclear?}
        big -- yes --> map[Map the decisions<br/>wayfinder]
        map --> grill
        big -- no --> grill[Question the idea<br/>grilling]
    end
    subgraph specify [2. Specify]
        direction LR
        spec[Write the spec<br/>and Scenarios<br/>to-spec, atdd] --> ok1{{Owner approves<br/>the Scenarios}}
        ok1 --> tickets[Split into tickets<br/>to-tickets]
    end
    subgraph build [3. Build]
        direction LR
        code[Tests first,<br/>then code<br/>atdd, tdd] --> review[Fresh reviews<br/>fidelity, module,<br/>code-review]
        review --> pr[PR ready<br/>for review<br/>pr]
        bug([Bug]) --> diag[Failing test,<br/>cause, fix<br/>diagnose] --> review
    end
    subgraph ship [4. Ship]
        direction LR
        ci[CI checks] --> ok2{{Owner reviews,<br/>labels, merges}}
        ok2 --> prod([Deploy to<br/>production])
    end
    plan --> specify --> build --> ship

    classDef owner fill:#fde68a,stroke:#b45309,color:#000
    classDef main fill:#bfdbfe,stroke:#1d4ed8,color:#000
    classDef sub fill:#bbf7d0,stroke:#15803d,color:#000
    classDef gh fill:#e5e7eb,stroke:#374151,color:#000
    class idea,bug,ok1,ok2 owner
    class big,map,grill,spec,tickets,pr main
    class code,diag,review sub
    class ci,prod gh
```

| Colour | Who                                    |
| ------ | -------------------------------------- |
| Yellow | The Owner                              |
| Blue   | The main agent session, with the Owner |
| Green  | Subagents                              |
| Grey   | GitHub: CI and the deploy              |

## Who is involved

```mermaid
flowchart LR
    owner([Owner])
    main[Main agent session]
    impl[Implementer subagents]
    rev[Reviewer subagents]
    gh[(GitHub:<br/>issues, PRs, CI)]
    env[Staging and<br/>production]

    owner -- "ideas, answers,<br/>approvals" --> main
    main -- "one ticket each" --> impl
    main -- "one review each" --> rev
    impl -- "commits" --> gh
    main -- "issues, PR" --> gh
    owner -- "reviews, labels,<br/>merges" --> gh
    gh -- "deploys" --> env
```

| Who                    | What it does                                                                                                                                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Owner                  | The one human. Decides what to build, answers questions, approves the specs and Scenarios, reviews each PR in GitHub, adds the labels that only a human may add, and merges.                                           |
| Main agent session     | The orchestrator. It plans, gives each piece of work to a subagent, passes feedback between subagents and the Owner, and checks the results. It makes only tiny changes itself (about two lines that need no thought). |
| Implementer subagent   | Does one ticket in its own worktree (a separate copy of the repo on its own branch): failing Scenario tests first, then the code.                                                                                      |
| Reviewer subagents     | Fresh subagents that did not write the code. They check the work against the spec and the rules: fidelity review, module review, `code-review`, `design-review`. They report; the implementer fixes.                   |
| GitHub                 | Holds the issues (types Discovery, Spec, Ticket, Bug), the PRs, the labels and CI. Two rulesets guard `main` (see [The rules on `main`](#the-rules-on-main)).                                                          |
| Staging and production | Two apps on Dokploy, the tool that runs the app on the Owner's server. A merge to `main` deploys production. The PR label `deploy-staging` deploys a PR to staging ([deploy.md](deploy.md)).                           |

## The skills, step by step

A **skill** is a written procedure that an agent follows. The skills are in `.agents/skills/`. Some only the Owner can start, by typing `/<name>`. The table lists them in flow order.

| Step  | Skill                              | Use it when                                                  | It produces                                                                      |
| ----- | ---------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| 1     | `wayfinder`\*                      | An idea is too big or unclear for one session                | A map issue (`wayfinder:map`) with Discovery tickets, resolved one at a time     |
| 1     | `research`                         | A question needs facts from primary sources                  | A Markdown file of findings, with a source for each claim, on a throwaway branch |
| 1     | `prototype`                        | A logic or UI question needs something to try                | Throwaway code: an HTML state-model demo, or UI variants on one page             |
| 1     | `grilling`                         | A plan or idea needs a stress test                           | Shared understanding: the Owner's answers, decision by decision                  |
| 1     | `domain-modeling`                  | A term or a hard-to-reverse decision comes up                | Changes to `GLOSSARY.md` or a new ADR in `docs/adr/`                             |
| 2     | `to-spec`\*                        | The idea is clear enough to build                            | A Spec issue with user stories and acceptance Scenarios                          |
| 2     | `atdd`                             | A spec needs Scenarios, or a ticket needs its Scenario tests | Gherkin Scenarios; later, failing `.feature` tests in a RED commit               |
| 3     | `to-tickets`\*                     | The Owner approved the spec's Scenarios                      | Ticket issues, each a thin end-to-end slice, with blocking links                 |
| 4     | `implement-spec`\*                 | The tickets exist                                            | The whole spec on one branch, in one PR, built by subagents                      |
| 4     | `tdd`                              | Inside each ticket, after the RED commit                     | Lower-level tests and the code, one red → green step at a time                   |
| 4     | `diagnose`                         | Something is broken, or a Bug issue is open                  | A failing test that proves the bug, its cause, then the fix                      |
| 4     | `design-review`                    | A UI change or prototype, before the Owner sees it           | A verdict on each `DESIGN.md` and `material-behaviour` rule                      |
| 5     | `code-review`                      | All tickets are done                                         | Two reports from parallel subagents: Standards and Spec                          |
| 5     | `pr`                               | Writing the PR body                                          | Summary, Evidence (before and after), Merge Danger                               |
| all   | `git-workflow`, `conventional-git` | Before a branch, commit, push or PR                          | Branch names and commit messages in the Conventional Commits format              |
| after | `retro`\*                          | After a session                                              | Proposed changes to the agents' instructions                                     |
| any   | `wait-what`\*                      | The agent's last message did not land                        | The same point, explained again in a new way                                     |

\* Only the Owner starts these skills.

Other skills support these steps: `material-behaviour` (how the UI behaves, per Material 3), `codebase-design` (words for module design, used by the module review), `c4-diff` (architecture diagrams of a change) and `writing-for-agents` (how to write a skill).

## The build loop

`implement-spec` builds a spec ticket by ticket. Tests come first at two levels: the Scenarios from the spec, then smaller tests under them.

A bug skips the plan and the spec. In `diagnose`, one implementer proves the bug with a failing test, finds the cause and fixes it. A new Scenario for a bug waits for the Owner's approval in the Bug issue, before the failing test is committed. Then the main session runs the same fresh reviews (the fidelity review only if the bug added a Scenario) and opens the PR.

```mermaid
sequenceDiagram
    actor O as Owner
    participant M as Main session
    participant I as Implementer
    participant R as Fresh reviewer
    participant G as GitHub and CI

    O->>M: Approves the Scenarios in the spec issue
    M->>I: Ticket, in its own worktree
    I->>I: atdd: Scenarios as .feature tests
    I->>G: RED commit: the tests fail for the right reason
    I->>I: tdd: red → green until the Scenarios pass
    I->>M: Done, with the RED commit SHA
    M->>R: Fidelity review and module review, in parallel
    R-->>M: OK, or findings for the implementer to fix
    M->>R: code-review on the whole branch
    R-->>M: Standards and Spec reports
    M->>G: PR ready for review
    G->>G: CI checks
    O->>G: Reviews the PR, adds labels, merges
    G->>G: Deploy to production
```

Key points:

- **Scenarios first.** A Scenario is a concrete example of one business rule, in Given/When/Then form. One `.feature` file holds the Scenarios of one rule. The Owner approves the Scenarios before any code.
- **Red before green.** The Scenario tests must fail first, for the right reason, in their own commit. Then `tdd` adds tests and code until they pass.
- **Fresh eyes.** The implementer never reviews its own work. The fidelity review checks that the tests still say what the approved Scenarios say ([fidelity-review.md](../.agents/skills/atdd/fidelity-review.md)). The module review checks the ticket's module design ([module-review.md](../.agents/skills/implement-spec/module-review.md)).
- **One PR per spec.** Each ticket's branch merges into the spec's branch. The PR stays a draft until the review is done.

## Where a test goes

Each test sits at the **lowest level that can see the result**. A [Device](../GLOSSARY.md) is a phone, laptop or other browser that runs FitAlly. Lower tests are fast and steady; end-to-end tests are slow and can fail for reasons that are not bugs.

```mermaid
flowchart LR
    q1{Can one module's API<br/>show the result?} -- yes --> d["@domain<br/>Vitest, one Device store"]
    q1 -- no --> q2{Does it need two Devices,<br/>the server or sign-in?}
    q2 -- yes --> s["@sync<br/>Vitest, sync world"]
    q2 -- no --> q3{Is the result in<br/>a component?}
    q3 -- yes --> c["@component<br/>Vitest browser mode"]
    q3 -- no --> q4{Does it exist only in a<br/>real browser or build?}
    q4 -- yes --> b["@browser<br/>Playwright E2E test"]
```

| Level        | Use it for                                                                            |
| ------------ | ------------------------------------------------------------------------------------- |
| `@domain`    | Rules inside one module: validation, numbering, search, counts                        |
| `@sync`      | Rules across Devices or the server: sync, conflicts, safety rules, backup and restore |
| `@component` | Logic in a Svelte component: sheet states, error text, what a button does             |
| `@browser`   | Offline use, the service worker, sign-in redirects, Back, the production build        |

Write one end-to-end test per spec, not one per `.feature` file. It proves that the real app connects what the lower tests cover. Write more only for behaviour that exists only in a real browser, or for a critical path such as lost data. UI details are `@component` tests. See [tdd/SKILL.md](../.agents/skills/tdd/SKILL.md) and [tdd/e2e.md](../.agents/skills/tdd/e2e.md).

## What stops a bad change

An agent can say "all tests pass" when they don't. It can also weaken a test until it passes. So we don't trust what the agent reports. We trust checks that run by themselves, and the human reviews only what no check covers.

```mermaid
flowchart LR
    a[Agent stops] --> h[Stop hooks:<br/>types, unit tests,<br/>design review]
    h --> p[Push to PR]
    p --> ci[CI checks]
    ci --> o[Owner review<br/>and labels]
    o --> m[Merge to main]
    m --> d[Deploy]
```

### Checks that run by themselves

| Check                                   | When it runs                                                                                                             | What it catches                                                                                                                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type check (`pnpm check`)               | Each time the agent stops; CI                                                                                            | Type errors, wrong Svelte usage                                                                                                                                                         |
| Lint (`pnpm lint`)                      | CI                                                                                                                       | Formatting, common code mistakes, shell script mistakes, new comments (`CODING_STANDARDS.md`), app words in `material-behaviour` and dependency patches (`scripts/check-repo-rules.sh`) |
| DESIGN.md lint (`pnpm lint:design`)     | Each time the agent edits `DESIGN.md`; CI                                                                                | Design tokens or components in `DESIGN.md` that break Google's DESIGN.md format, and unused tokens                                                                                      |
| Unit tests (`pnpm test:unit`)           | Each time the agent stops; CI                                                                                            | Server, database, auth and script bugs, and Scenarios (Vitest). Component Scenarios run in Chromium: install it first with `pnpm test:e2e:install`                                      |
| Design review asked                     | Each time the agent stops                                                                                                | A UI change (`.svelte` or `.css` in `src/`) in this session that the `design-review` skill has not passed yet on this branch                                                            |
| Migrations (`pnpm test:migrations`)     | CI                                                                                                                       | A schema change that no migration covers yet, or a migration that does not apply                                                                                                        |
| End-to-end tests (`pnpm test:e2e`)      | CI on Firefox; weekly on Chromium                                                                                        | Broken pages, navigation, sign-in, offline use (Playwright, phone-sized screen)                                                                                                         |
| Mutation testing (`pnpm test:mutation`) | The agent, on the changed lines (`pnpm test:mutation:changed`); CI, on each PR, only the changed lines; weekly on `main` | Unit tests that run code but don't really check it (see below)                                                                                                                          |
| Tests kept (`pnpm test:kept`)           | CI, on each PR                                                                                                           | A change that deletes tests, removes assertions or skips tests                                                                                                                          |
| Starters frozen (`pnpm test:starters`)  | CI, on each PR                                                                                                           | A change that edits or removes a starter Exercise that has shipped                                                                                                                      |
| No AI trailers                          | CI, on each PR                                                                                                           | A commit with an AI trailer, such as `Co-Authored-By` (`scripts/check-commit-trailers.sh`)                                                                                              |
| Owner approval                          | CI, on each PR                                                                                                           | A commit that changes a sensitive file (`scripts/sensitive-files.txt`) and that the owner has not approved                                                                              |

"CI" means: on every push to `main`, on every push to a PR that is ready for review, and once when a PR is marked ready. CI doesn't run on draft PRs, to save CI minutes. Tests kept, Starters frozen, Mutation testing (changed files), No AI trailers and Owner approval run only on PRs. When a PR or a push changes only docs or agent files (`*.md`, `docs/`, `.agents/`, `.claude/`, `skills-lock.json`), CI skips the end-to-end tests (`scripts/ci-changed-code.sh`). "Weekly" means: every Monday at 03:00 UTC on `main` (`.github/workflows/weekly.yml`). On the first Monday of each month, the mutation run tests every bug again. On a PR, mutation testing tests only the changed files in `src/lib/server/`, `src/lib/sync/` and `src/lib/exercises/` (`scripts/ci-mutate-files.sh`), because a run on all files takes 70 to 150 minutes.

"Each time the agent stops" is a Claude Code hook (`.claude/settings.json`). When the agent wants to stop with uncommitted changes, the hook runs the type check and the unit tests. If they fail, the agent must keep working. A second hook (`scripts/design-review-check.sh`) checks two things: the session changed the UI, and the branch's UI differs from the last design review that passed on that branch. If both are true, the agent must run the `design-review` skill first. A session start hook saves the UI at the start of the session, so a session that changes no UI is not asked for a review. If that record is missing, the hook checks only the branch. This hook blocks only once in a row, so the agent can still stop to ask you a question.

Nothing deploys to production unless every CI check passes. A merge that changes only docs or agent files doesn't deploy. So if a deploy fails, a later docs-only push doesn't fix it: re-run the newest CI run on `main` that changed app code ([deploy.md](deploy.md), step 4). A staging deploy does not wait for the checks: staging has its own database, and its data can be lost.

### The rules on `main`

Two GitHub rulesets guard `main`:

| Ruleset                        | What it does                                                                                                                                                                           |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| main: changes only through PRs | A change reaches `main` only through a PR. Nobody can delete `main` or force-push to it.                                                                                               |
| main: checks must pass         | A PR merges only when these checks pass: Quick checks; Type check, lint and unit tests; End-to-end tests / firefox; Mutation testing (changed files); No tests lost; `owner-approval`. |

Quick checks is one CI job that detects code changes, runs No AI trailers and Starters frozen, and lists the lines to mutate. One job costs fewer CI minutes than four.

Because `owner-approval` is required, a PR that changes a sensitive file can't merge until the Owner adds the `owner-approved` label.

### What keeps the agent from going around the checks

The Claude Code settings (`.claude/settings.json`) apply to every agent session in this repo:

- **The human merges.** The agent can't run `gh pr merge` or push to `main`.
- **The checks stay as they are.** The agent can edit any file, but a PR that changes a sensitive file merges only after you approve it (see Owner approval below). Sensitive files are the files that set up the checks, the migrations, decisions (`GLOSSARY.md`, ADRs), agent instructions, and dependencies (`package.json`, `pnpm-lock.yaml`); `scripts/sensitive-files.txt` lists them. Look at those diffs closely.
- **The human makes the migrations.** `drizzle/` is a sensitive file, so a migration merges only with your approval. While a PR is in progress, the tests build their database straight from `src/lib/server/db/schema.ts`, and only `pnpm test:migrations` fails. After you approve the schema, you make the migration as the last commit of the PR (`drizzle/README.md`).
- **Fewer tests is the human's call.** The agent can't use the `tests-reduced` label.
- **Commits don't credit an AI.** Claude Code adds no `Co-Authored-By` line to commits. CI fails a PR when one of its commits has an AI trailer anyway (`scripts/check-commit-trailers.sh`).
- **No new comments.** Code says what it does through names, types and tests. `pnpm lint` fails when a file has more comments than its allowance, and the allowance only goes down: a ratchet (`CODING_STANDARDS.md`, "Comments").

**Mutation testing** checks the tests themselves. The tool, Stryker, makes many small bugs in the code, one at a time. For example, it changes `>` to `>=` or deletes a line. Then it runs the unit tests. A good test suite fails for each bug. The mutation score is the percentage of bugs that the tests catch. The run fails when the score of the server and sync code is below the `break` value in `stryker.config.json`. To see which bugs the tests missed, run `pnpm test:mutation` and open `reports/mutation/mutation.html`.

Stryker runs in incremental mode. It keeps its last result in `reports/stryker-incremental.json` and tests again only the bugs in changed code or covered by changed tests. On a PR, CI mutates only the lines that the PR added or changed, as Google does in code review. `scripts/ci-mutate-files.sh` lists them as Stryker line ranges, such as `src/lib/sync/store.ts:40-62`. It joins changes at most 3 lines apart into one range. A new file is mutated whole. A change that only deletes lines gives no range. Stryker makes a bug only when all of its code is inside a range. CI splits the ranges into 4 shards (parallel jobs). `scripts/ci-mutation-shards.sh` balances the shards by an estimate of the mutants in each range, so the ranges of one file can go to different shards. The job "Mutation testing (changed files)" scores only the bugs inside the ranges, each from the shard that tested it. Each shard's report also holds results from `main` for other code; the job does not count them. Each shard restores this file read-only from the newest weekly run on `main`, so it tests again only the bugs in changed code or covered by changed tests. A PR never saves the file. Limit: Stryker reuses a "killed" result when the bug's own code and one test that killed it are unchanged. It does so even if other functions in the file, `beforeEach` blocks, helpers, imports or configs changed. To test every bug again, use `--force`. Stryker's own `break` check is off on a PR. Instead, `scripts/ci-mutation-report.ts` fails the check only when there are 10 or more mutants (bugs that Stryker made) and their score is below the `break` value. With fewer than 10 mutants, one surviving bug can drop the score below the `break` value, so the check only warns. Bugs in unchanged lines or other files that a change can affect, for example through a shared helper, are caught by the weekly and monthly runs. The weekly run on `main` (`.github/workflows/weekly.yml`) keeps this file between runs and starts from its last result. On the first Monday of each month it tests every bug again. Stryker can't see changes to other files, such as dependencies, configs or shared test helpers. After a big change to dependencies or configs, run `weekly.yml` by hand from the Actions tab and turn on the `force` input. Then it tests every bug again. To test every bug again on your machine, run `pnpm test:mutation --force`.

The `break` value is a ratchet. It starts just below the score we have, and goes up when tests get better. It never goes down. In December 2026 the score was 86%, and the `break` value is 85%. Many of the missed bugs are in sign-in code that only the end-to-end tests check, and Stryker can't see those tests.

**Owner approval** (`.github/workflows/owner-approval.yml`) sets the commit status `owner-approval` on each PR head. It fails when the PR changes a file that matches `scripts/sensitive-files.txt`. To approve, the owner reviews those files and adds the label `owner-approved`: that sets success on that commit, and the workflow removes the label. A new push is a new commit, so it needs a new approval. The workflow runs from `main`, so a change to the gate takes effect only after it merges. This is a guard against mistakes, not against a determined agent: agents use the owner's GitHub token, so they could set the status or the label another way. The Claude Code settings block the obvious ways. The real fix is a separate GitHub account for agents.

**Tests kept** compares each changed test file with `main`. A test file must not lose tests or assertions, and must not get more skipped tests. In a `.feature` file, the assertions of a Scenario are its Then steps and the And and But steps after them. A Scenario must not lose one of these. A Scenario that is renamed or removed loses all of them, so renaming a Scenario also needs the label. When a change removes tests on purpose, the owner adds the label `tests-reduced` to the PR. The Claude Code settings block the agent from using this label.

**Starters frozen** compares `src/lib/exercises/starters.shipped.jsonl` with `main`. The file has one line per shipped starter Exercise, and a unit test keeps it the same as `starters.ts`. Every line on `main` must stay as it is; new lines may be added at the end. Devices build starting records from their own copy of the app, so an edited or removed starter would show different data on different app versions ([ADR 0002](adr/0002-starting-records.md)). To fix a shipped value, write a real change through the change log.

### What a human checks

The checks above can't tell if the code does the right thing. They can only tell if it does what the tests say. So the human checks these:

1. **The spec.** What to build, and what "done" means. Each feature starts as a GitHub issue of type Spec. This is where the human's time is worth the most.
2. **The test names.** In each PR, read the names of the new tests. Together, they must describe the behaviour in the spec. You don't need to read the code if the tests are right and the mutation score is good. The PR check "Mutation testing (changed files)" shows the score and the number of mutants for the changed files in its summary, with a table of the surviving bugs. Each surviving bug also shows as a warning on its line in the PR diff.
3. **The risky areas, line by line.** A bug here can lose data:
   - sync and conflict rules,
   - the database schema (`src/lib/server/db/schema.ts`), before you generate its migration,
   - sign-in and the allow-list,
   - backup and restore.
4. **The app itself.** Use the feature on your phone before you merge.

### What no check covers yet

- The mutation score covers only `src/lib/server/`, `src/lib/sync/`, `src/lib/exercises/` and `src/lib/programs/`, without the generated `auth-schema.ts` and without `starters.ts`. Navigation, the device-side auth cache and `scripts/start.js` have unit or component tests, but Stryker doesn't mutate that code. Stryker runs all Vitest tests, component tests too, but not the end-to-end tests.
- No check stops the end-to-end suite from growing. The `code-review` skill blocks each new or changed end-to-end test that names no admission rule (`.agents/skills/tdd/e2e.md`), and it reports the end-to-end test count before and after.
- If an agent wants a test to pass, it can also special-case the code or hard-code a result. The tests-kept check can't see that. A review against the spec can.
- **The Claude Code rules match the tool, not the effect.** An agent could still change a guarded file with a shell command, for example `sed`, instead of the Edit tool. Each rule makes going around the checks a visible, deliberate act. It doesn't make it impossible.

## What the Owner does

The Owner's time goes where no check can help: deciding what is right.

| When      | The Owner                                                                                                  |
| --------- | ---------------------------------------------------------------------------------------------------------- |
| Planning  | Answers the agent's questions (`grilling`, `wayfinder`) and approves the ticket breakdown                  |
| Spec      | Approves the Scenarios in the spec issue: the first human gate. Then the spec gets `ready-for-agent`       |
| PR        | Reviews the PR in GitHub, not on a local copy: the test names, the risky areas, sensitive files            |
| Labels    | Adds `owner-approved` for sensitive files, `tests-reduced` for removed tests, `deploy-staging` to try a PR |
| Migration | Makes the database migration as the last commit of the PR, after approving the schema                      |
| Merge     | Merges when every check is green                                                                           |

## Branches

`main` is the only long-lived branch, and production deploys from it ("trunk-based"). See [git-workflow](../.agents/skills/git-workflow/SKILL.md).

```mermaid
gitGraph
    commit id: "main"
    branch feat/42-spec
    commit id: "RED: scenarios"
    commit id: "GREEN: code"
    commit id: "review fixes"
    checkout main
    branch research/topic
    commit id: "findings"
    checkout main
    merge feat/42-spec id: "PR merged"
```

| Branch                                 | Rule                                                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Feature branch, such as `feat/42-name` | One per issue, and one PR per issue. Decisions and agent instructions from planning a spec go on it too |
| Ticket branches                        | Short-lived, one per ticket in its own worktree. They merge into the spec's branch, not into `main`     |
| `research/<name>`, prototypes          | Throwaway. Pushed so others can read them, never merged                                                 |
| `main`                                 | Changes only through a merged PR. Agents never push to it                                               |

Branch names and commit messages follow Conventional Commits (the `conventional-git` skill), for example `feat/42-user-authentication` and `docs: add the factory overview`.
