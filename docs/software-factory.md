# The software factory

## In short

The software factory is how FitAlly gets built. You, the **Owner**, decide what to build and merge the result. AI agents plan, write the tests and the code, and review each other. Automatic checks catch mistakes, because an agent can say "all tests pass" when they don't.

For the app itself, see [README.md](../README.md).

## The flow

A **Scenario** is one concrete example of a business rule, in Given/When/Then form. You approve it in plain English, and it later runs as a test. **CI** is the set of checks that GitHub runs on a PR.

```mermaid
flowchart TB
    idea([Idea]) --> plan[1. Plan<br/>wayfinder, grilling]
    plan --> spec[2. Specify<br/>to-spec]
    spec --> ok1{{You approve<br/>the Scenarios}}
    ok1 --> tickets[Split into tickets<br/>to-tickets]
    tickets --> ok2{{You approve<br/>the tickets}}
    ok2 --> build[3. Build<br/>implement-spec:<br/>failing tests, then code]
    bug([Bug]) --> diag[Failing test, cause, fix<br/>diagnose]
    build --> review[Fresh agents review]
    diag --> review
    review --> ci[4. Ship<br/>CI checks the PR]
    ci --> ok3{{You review,<br/>try it and merge}}
    ok3 --> prod([Production])

    classDef owner fill:#fde68a,stroke:#b45309,color:#000
    classDef agent fill:#bbf7d0,stroke:#15803d,color:#000
    classDef gh fill:#e5e7eb,stroke:#374151,color:#000
    class idea,bug,ok1,ok2,ok3 owner
    class plan,spec,tickets,build,diag,review agent
    class ci,prod gh
```

Yellow is you, green is agents and grey is GitHub.

## What only you do

| When                | What you do                                                                                                                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Start               | Type the command for each stage: `/skill:wayfinder` (a big or unclear idea), `/skill:to-spec`, `/skill:to-tickets`, `/skill:implement-spec`. For a bug, just describe it.                              |
| Plan                | Answer the agent's questions.                                                                                                                                                                          |
| Specify             | Approve the Scenarios, also a new Scenario for a bug. Then approve the ticket breakdown. This is where your time is worth the most.                                                                    |
| Read the tests      | Read the names of the new tests: together they must describe what you asked for.                                                                                                                       |
| Read risky files    | Read the sensitive files, and any change to sync, the database schema, sign-in or backup, line by line.                                                                                                |
| Try it              | Use the feature on your phone. Push the PR's code to the branch `staging` to put it there ([deploy.md](deploy.md)).                                                                                    |
| Allow an exception  | Approve the PR in GitHub when it changes a sensitive file or removes tests on purpose, and approve it again after each new push. The bot account must open the PR, because you can't approve your own. |
| Change the database | Approve the schema, then make the migration as the last commit of the PR ([drizzle/README.md](../drizzle/README.md)).                                                                                  |
| Merge               | Merge when every check is green. A merge that changes app code deploys to production.                                                                                                                  |
| Afterwards          | Type `/skill:retro` to improve the agents' instructions. Type `/skill:wait-what` at any time when an answer is not clear.                                                                              |

## What agents do

- **The main session** plans, gives each piece of work to another agent, and checks the results.
- **Implementers** each build one ticket. They write the tests first and show them failing, then write the code.
- **Reviewers** are fresh agents that did not write the code. They check that the tests still match your Scenarios, that the design is sound, that the code follows the spec and the standards, and that a UI change follows [DESIGN.md](../DESIGN.md).

One spec or bug gives one PR. It stays a draft until the work is done and checked.

Agents work in Pi, a coding agent for the terminal. Its settings are in `.pi/settings.json`, its extensions in `.pi/extensions/` and its subagent roles in `.pi/agents/`. Agents follow written procedures called **skills**, in `.agents/skills/`.

## What stops a bad change

- **Type check and unit tests** run when an agent stops with uncommitted changes, and in CI.
- **Design review** is asked for when an agent changed the UI.
- **Lint** finds format errors, common mistakes and code comments.
- **Migration check** finds a schema change without a migration.
- **End-to-end tests** use the app in a real browser.
- **Tests kept** finds removed or skipped tests. It then fails until you approve the PR.
- **Starters frozen** finds a changed starter Exercise that has already shipped.
- **Owner approval** asks for your review when a PR changes a sensitive file. These files hold the checks, migrations, decisions, agent instructions and dependencies. `.github/CODEOWNERS` lists them. The review blocks the merge only with the GitHub settings in [checks.md](agents/checks.md#owner-approval).

**Mutation testing** is a weekly health check of `main`, not a check of each PR. It adds small bugs to the code and checks that the tests catch them. When too many get through, it opens a GitHub issue.

GitHub lets a change into `main` only through a PR with the required checks passed. The guard in `.pi/extensions/` blocks agents from merging and from pushing to `main`.

[docs/agents/checks.md](agents/checks.md) has the details of each check and what to do when it fails.

## What the checks can't catch

- **The wrong feature.** Checks only prove that the code does what the tests say.
- **A faked result.** An agent can write code that only satisfies the test. A review against the spec can find this.
- **Weak tests outside the measured folders.** Mutation testing covers only the folders in `stryker.config.json`.
- **A determined agent.** The guard in `.pi/extensions/` matches only known commands. It stops mistakes, not intent. An agent that uses your GitHub login can do what you can do, so agents need their own account.
