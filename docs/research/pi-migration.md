# Research: move agents from Claude Code to Pi (issue #116)

Researched 2026-12-23 against primary sources. Each claim has its source next to it. "Not confirmed" means that no primary source said it, or that it needs a test. Pi was read, not installed or run. So "works" means "the docs or the source say so".

This note builds on two notes from #105, on branch `docs/105-agent-github-identity`: `docs/research/agent-github-identity.md` and `docs/research/agent-sandbox.md`. It also builds on open PR #131, which sets up an agent account and code-owner review.

## Answer

The move is possible, and most of the repo works as it is. Do it in stages: finish #131, put Pi in a container, try it on one real ticket, then switch.

- **Works as is:** `AGENTS.md`, all 23 skills, `gh` and `git`, all CI jobs, and all GitHub rules.
- **Needs a change:** the hooks and deny rules (a small Pi extension replaces them), subagents (Pi has none built in), and text that names Claude Code.
- **Lost:** the auto mode check. Pi has no permission prompts and no classifier. A container and the GitHub rules must do that job.
- **Models:** a ChatGPT plan works in Pi, and OpenAI lists Pi as an integration. Don't use a Claude plan in Pi: use a Claude API key (section 6).
- **Biggest trap:** with the main subagent package, a guard extension doesn't load in foreground subagents unless you register it for them (section 3).

## Which project "Pi" is

| Fact        | Value                                                                                                                                                     |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository  | [earendil-works/pi](https://github.com/earendil-works/pi). The old `badlogic/pi-mono` address redirects there                                             |
| Package     | [`@earendil-works/pi-coding-agent`](https://www.npmjs.com/package/@earendil-works/pi-coding-agent). The old `@mariozechner/pi-coding-agent` is deprecated |
| Version     | 1.11.0, released 2026-12-21, commit `968e938`. Version 1.0.0 came out on 2026-10-01                                                                       |
| Licence     | [MIT](https://github.com/earendil-works/pi/blob/v1.11.0/LICENSE), copyright Earendil Inc.                                                                 |
| Maintainers | Earendil. The package author is Mario Zechner; the npm maintainers are `badlogic`, `mitsuhiko` and `rwachtler`                                            |
| Needs       | Node 22.19 or newer. This repo uses Node 24 (`package.json`)                                                                                              |

Pi "ships with powerful defaults but skips features like sub-agents and plan mode" ([README](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/README.md)). You add features with **extensions**: TypeScript files that run inside Pi. Pi moves fast: 11 minor releases in under 3 months. Pin the version.

## 1. Instructions and skills

**`AGENTS.md` works as is.** In each folder Pi loads the first file that exists: `AGENTS.override.md`, `AGENTS.md`, then `CLAUDE.md` ([resource-loader.ts](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/src/core/resource-loader.ts)).

- Our `CLAUDE.md` holds only `@AGENTS.md`. Pi never reads it, because `AGENTS.md` comes first. The loader has no code for `@` imports, so don't put rules in `CLAUDE.md`.
- For a worktree inside the main checkout (`.claude/worktrees/…`), the same file skips the main checkout's copy. So the rules load once.

**The skills work where they are.** The real files are in `.agents/skills/`. Each entry in `.claude/skills/` is a symlink to them. Pi reads `.agents/skills/` itself ([skills](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/skills.md)). It doesn't need `.claude/skills/`.

| What our skills use                                             | In Pi                                                                                                             |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `name`, `description` (all 23)                                  | Supported. All are under the limits (64 and 1024 characters)                                                      |
| `disable-model-invocation` (7 skills, such as `implement-spec`) | Supported. The model can't see the skill; you start it                                                            |
| `license`, `compatibility`, `metadata`                          | Part of the skill standard; no effect here                                                                        |
| `allowed-tools` (`conventional-git`)                            | "Parsed but ignored by Pi". No loss: Pi doesn't ask for approval anyway                                           |
| `user-invocable` (`conventional-git`)                           | Not a field Pi knows. No effect                                                                                   |
| `agents/openai.yaml` files                                      | Not read by Pi's skill loader                                                                                     |
| "Call the Skill tool with `tdd`" (8 files)                      | Pi has no Skill tool. The model reads `SKILL.md` with the `read` tool. Change the words to "load the skill `tdd`" |
| "Start a fresh subagent", "background agent"                    | Needs the subagent package (section 2)                                                                            |
| `/to-spec`, `/wayfinder`                                        | The command is `/skill:to-spec`. A prompt template or extension command could give the short name                 |

None of the skills that another skill calls is hidden from the model.

**Trust:** Pi loads `.agents/skills` and `.pi/` only after you trust the folder. In non-interactive modes it skips them unless you pass `--approve` or saved the decision before ([security](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/security.md)). A saved decision for the repo root also covers worktrees below it.

**Web research:** the built-in tools are `read`, `bash`, `edit`, `write`, `grep`, `find` and `ls` ([CLI](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/cli.md)). There is no web search tool. The `research` skill needs `curl` or an extension, for example [pi-web-access](https://github.com/nicobailon/pi-web-access) (not reviewed). `design-review` uses Playwright scripts, so it needs nothing new.

## 2. Subagents

Pi has no built-in subagents. The choices:

| Choice                                                                                                                                               | Background runs                     | Fits our rules                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------- |
| [Example extension](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/examples/extensions/subagent/README.md) in Pi's own repo | No. The main agent waits            | Partly. Each subagent is a new `pi` process with a fresh context. At most 8 tasks, 4 at once |
| [`pi-subagents`](https://github.com/nicobailon/pi-subagents) 0.91.0, MIT                                                                             | Yes, and it wakes the main agent    | Yes. Fresh context, worktrees, a model per role, steer, resume and stop                      |
| No package: you start one Pi session per role                                                                                                        | You do it by hand, for example tmux | Only for small work. `implement-spec` would not run by itself                                |

`pi-subagents` is the best fit, with a risk: it is third-party, before 1.0, and one person wrote most of it. It runs with your full rights. Pin the exact version and read the diff before each update.

How the rules in `AGENTS.md` map to `pi-subagents` ([agents](https://github.com/nicobailon/pi-subagents/blob/5d9cde8aec8f0ab44a4716f9b0ee2d4c9af2ffb0/docs/agents.md), [workflows](https://github.com/nicobailon/pi-subagents/blob/5d9cde8aec8f0ab44a4716f9b0ee2d4c9af2ffb0/docs/workflows.md), [configuration](https://github.com/nicobailon/pi-subagents/blob/5d9cde8aec8f0ab44a4716f9b0ee2d4c9af2ffb0/docs/configuration.md)):

| Our rule                                       | In `pi-subagents`                                                                                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| The main session orchestrates                  | The main Pi session has the `subagent` tool                                                                                                       |
| One subagent implements                        | An agent file, for example `.pi/agents/implementer.md`, with its own model and tools                                                              |
| A fresh subagent reviews                       | Set `context: "fresh"`, or `defaultSubagentContext: "fresh"` for all. Leave `edit` and `write` out of the reviewer's tools. It still needs `bash` |
| A subagent doesn't hand work on                | The default. A child gets the `subagent` tool only if its file lists it                                                                           |
| Each implementer has its own worktree          | `worktree: true`, or our own `git worktree` steps. Keep ours: the package's default folder and branch names differ from `git-workflow`            |
| Files from `.worktreeinclude` in each worktree | Claude Code copies these. With Pi, a script must do it (`worktreeSetupHook`, or a line in `git-workflow`)                                         |
| Subagents get `AGENTS.md`                      | Set `inheritProjectContext: true` and `inheritSkills: true` in our agent files                                                                    |

## 3. Guard rails

Pi "does not ask for approval before every tool call" ([security](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/security.md)). Its extensions can block a call: the `tool_call` event accepts `{ block: true, reason }` ([extensions](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/extensions.md)).

### Deny rules in `.claude/settings.json`

GitHub state read with `gh api` on 2026-12-23. Both rulesets have an empty bypass list.

| Rule today                             | Enforced by GitHub today?                                                 | After #131                                                         | In Pi                 |
| -------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------ | --------------------- |
| `git push*main*`                       | **Yes.** `main` takes changes only through a PR                           | Same                                                               | Optional second layer |
| `gh pr merge*`, `gh api*/merge*`       | **No.** Agents use the owner's token, which can merge a green PR          | Expected yes, by "Restrict updates". Not tested yet (#131, step 8) | Keep in the extension |
| `*owner-approved*`, `gh api*statuses*` | Partly. The check is required, but a label starts it                      | Not needed. Code-owner review replaces the label                   | Drop                  |
| `*tests-reduced*`                      | **No.** `tests-kept.yml` checks that the label is there, not who added it | **Still no.** The agent account can add labels                     | Keep in the extension |

`tests-reduced` is the one rule that GitHub never enforces. Fix it on GitHub: let the workflow accept the label only if the owner added it. That works for any agent tool.

The rules match text, so they also block harmless reads. A read-only `gh api` call for commit statuses was denied during this research. An extension can check the command more exactly.

### Auto mode check: lost

In auto mode, "a classifier model reviews actions before they run and blocks the ones it judges risky". It also checks subagents, and it "does not guarantee safety" ([permission modes](https://code.claude.com/docs/en/permission-modes)). Pi has nothing like it. What takes its place:

1. A container with only the agent's credentials (section 5). This limits the damage, not the action.
2. The GitHub rules from #131.
3. A `tool_call` extension for the few rules above.
4. Possible, not recommended first: `pi-subagents` can send a subagent's calls to a model for approval, but it never checks `bash`, where our risk is ([watchdog](https://github.com/nicobailon/pi-subagents/blob/5d9cde8aec8f0ab44a4716f9b0ee2d4c9af2ffb0/docs/watchdog.md#native-child-tool-permissions)).

### Hooks in `.claude/settings.json`

| Hook                                               | Pi event                                                                | Also in CI?                            | Change                                                                                             |
| -------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------- |
| After an edit: `design-md-hook.sh`                 | `tool_result` for `edit` and `write`                                    | Yes, `pnpm lint:design`                | The extension must send the path as `tool_input.file_path`. Pi calls it `path`                     |
| On stop: `agent-stop-check.sh`                     | `agent_before_settle` with `continue: true`                             | Yes, `pnpm check` and `pnpm test:unit` | Run it, and send its error text back to the agent on exit code 2                                   |
| On stop: `design-review-check.sh`                  | Same                                                                    | **No.** This hook is the only check    | The extension must send `session_id` and `stop_hook_active`, or the hook can block again and again |
| On start: `design-review-check.sh --session-start` | `session_start`                                                         | No                                     | Send `session_id`                                                                                  |
| On start: `prune-worktrees.sh`                     | `session_start`, reason `startup`                                       | No; it only cleans up                  | Run it in the background                                                                           |
| `attribution.commit: ""`                           | Not needed. I found no commit trailer text in Pi's system prompt source | Yes, `check-commit-trailers.sh`        | None                                                                                               |

The scripts use `$CLAUDE_PROJECT_DIR` and fall back to the current folder. The extension can set that variable, so the scripts can stay the same at first.

### The trap with subagents

In `pi-subagents`, foreground subagents "never load the parent's ambient extensions". So a guard in `.pi/extensions/` protects the main session and background subagents, but not foreground ones. The package documents a fix that fails closed: register the guard as a required extension ([Keep a guard in every child](https://github.com/nicobailon/pi-subagents/blob/5d9cde8aec8f0ab44a4716f9b0ee2d4c9af2ffb0/docs/agents.md#keep-a-guard-in-every-child)). Test it with a harmless blocked command in the main session, a foreground subagent and a background subagent.

An agent can still edit the guard in its own checkout. That is also true of `.claude/settings.json` today. Add `/.pi/` to CODEOWNERS so that such a change can't merge without the owner.

## 4. GitHub identity

**Works as is.** Pi needs no GitHub integration. It runs `gh` and `git` through `bash` with the environment of the Pi process. #131 uses a machine account (a second GitHub user) with a 90-day classic token and an SSH key. Put both in the agent container only, as #131 step 5 says. Nothing in that setup names Claude.

- If you choose the GitHub App instead, its token lasts 1 hour (#105 note, section 1). Use the `gh` wrapper and git credential helper from that note. Pi can also set variables for each command ([bash-spawn-hook.ts](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/examples/extensions/bash-spawn-hook.ts)).
- A variable in Pi's environment is visible to every command the agent runs. The limits must come from the token's rights and the GitHub rules.
- #131 lists a gap that applies to Pi too: the agent account can push a workflow that reads the Dokploy secrets before review.

Without #131, Pi would use the owner's token with fewer local guards than today. So #131 comes first.

## 5. Sandbox

The #105 recommendation holds: a **plain container**. Pi says the same: running all of Pi in a container, VM or sandbox "is usually the strongest practical option" ([security](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/security.md)).

| Option in `agent-sandbox.md`        | With Pi                                                                                                                                                                                                                                                                                   |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plain container (recommended)       | Pi documents [a Dockerfile](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/containerization.md) on Node 24. Add pnpm, `gh`, tmux and the Playwright browsers. Keep `~/.pi/agent` in a named volume; don't mount the owner's                                 |
| Claude Code dev container           | Use only its firewall script. Replace the allowed hosts: your model provider, npm, GitHub                                                                                                                                                                                                 |
| Docker Sandboxes                    | **Changed since that note.** Docker now publishes [`sbx/pi`](https://hub.docker.com/r/sbx/pi), which keeps the API key outside the sandbox. Docker's [agent list](https://docs.docker.com/ai/sandboxes/agents/) still doesn't name Pi. The kit trusts the workspace and asks no questions |
| Separate macOS user                 | Works, but has no network control                                                                                                                                                                                                                                                         |
| T3 Code (phone and browser control) | [Supports Pi](https://github.com/pingdotgg/t3code/blob/main/docs/user/providers-pi.md) 0.84.3 and later. Its "Supervised" mode asks before commands and edits. Its auto mode doesn't work with Pi                                                                                         |

Install the subagent package when you build the image, and make `~/.pi/agent/extensions` read-only. The sizing in `agent-sandbox.md` should hold, because tests use most of the memory. Pi's own memory use is not measured.

## 6. Models

### Plan or API key

| Provider | Can a plan be used in Pi?                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OpenAI   | **Yes.** OpenAI lists Pi under "Open-source integrations", and use counts toward the plan's limits ([Sign in with ChatGPT](https://learn.chatgpt.com/docs/sign-in-with-chatgpt)). In Pi: `/login openai`. For automation, "API keys are still the recommended default" ([auth](https://learn.chatgpt.com/docs/auth))                                                                                                                                                                                                                                                                   |
| Claude   | **Don't.** The "preferred way" for third-party tools is an API key. Anthropic "may at its discretion" allow plan use, and can charge it to usage credits. Tools that "misrepresent their identity to Anthropic's servers" are prohibited ([login article](https://support.claude.com/en/articles/13189465-log-in-to-your-claude-account)). With a plan token, Pi sends a `claude-cli` user agent and the text "You are Claude Code" ([source](https://github.com/earendil-works/pi/blob/v1.11.0/packages/ai/src/api/anthropic-messages.ts)). My reading: that is a risk to the account |

Two details on Claude:

- Anthropic's pages differ. A June 2026 update says that Agent SDK and "third-party app usage still draw from your subscription limits" ([Agent SDK article](https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan)). Pi itself warns that such use "draws from extra usage and is billed per token" ([source](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/src/modes/interactive/interactive-mode.ts)).
- Pi's [list of supported plans](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/subscriptions.md) leaves Claude out.

**Plans can include API credits**, which work with a normal API key:

- Claude Max $100 and Ultra $200 a month; Pro gets none ([Anthropic](https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers)). The page covers the "Claude API" and excludes Claude Code. It doesn't name third-party tools.
- ChatGPT Pro $100, $200 or $500 a month, by tier ([OpenAI](https://developers.openai.com/api/docs/guides/chatgpt-api-credits)). Plus is not in the table.

### Models and prices for each role

Prices in USD per million tokens, from [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) and [OpenAI](https://developers.openai.com/api/docs/pricing) on 2026-12-23. OpenAI prices are for requests up to 272,000 input tokens; longer ones cost more.

| Role         | Proposal            | Input | Cache read | Output | Why                                                                          |
| ------------ | ------------------- | ----- | ---------- | ------ | ---------------------------------------------------------------------------- |
| Orchestrator | `claude-opus-5-6`   | $4    | $0.20      | $20    | Long sessions with many decisions, few tokens written                        |
| Implementer  | `claude-sonnet-5-6` | $2    | $0.10      | $10    | Most of the tokens are here. Half the price of Opus                          |
| Reviewer     | `gpt-6.2-sol`       | $2    | $0.10      | $10    | Another vendor may see other mistakes. Pi's default OpenAI model since 1.6.0 |
| Search work  | `claude-haiku-5-5`  | $0.10 | $0.01      | $0.50  | Prompts over 100,000 tokens cost 5 times more                                |

These are proposals, not test results. No model was compared on this repo. With a ChatGPT plan, OpenAI models in all roles may cost least. Issue #135 (evals for skills) could compare them.

**Example, not a measurement:** a session with 5M cache reads, 0.5M cache writes (5-minute) and 0.1M output costs $5.50 on Opus 5.6 and $2.75 on Sonnet 5.6.

**Set a model for each role:** `model:` in the agent file, or `subagents.agentOverrides.<name>.model` in `.pi/settings.json` ([models](https://github.com/nicobailon/pi-subagents/blob/5d9cde8aec8f0ab44a4716f9b0ee2d4c9af2ffb0/docs/models.md)). The main session uses `--model` or the saved default.

**Track cost:** Pi shows cost in the footer and in `/session` ([sessions](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/sessions.md)). Use `/subagent-cost` for the total with subagents: Pi's own total can miss background ones ([observability](https://github.com/nicobailon/pi-subagents/blob/5d9cde8aec8f0ab44a4716f9b0ee2d4c9af2ffb0/docs/observability.md#usage-and-cost-accounting)). These are estimates from list prices. Set a hard spend limit at the provider.

## 7. CI and the Claude GitHub app

**No CI job needs an agent.** None of the 7 files in `.github/workflows/` names Claude, Anthropic or an agent. They run checks, tests and deploys.

**The Claude GitHub app does nothing visible here.** On the newest commit of 7 recent PRs (#117 to #150), only `github-actions` and `netlify` have check suites. The newest 100 issue and PR comments are from the owner's account and `github-actions[bot]`. There are no review comments in the repo. Local sessions open the PRs with the owner's account. Not confirmed: whether the app is installed. The owner can look in **Settings → GitHub Apps**. If it is there, removing it should change nothing in CI.

If you want an agent in CI later:

```sh
pi --print --approve --no-session --model anthropic/claude-sonnet-5-6 "Review this change"
```

- Pass the key as a secret, for example `ANTHROPIC_API_KEY`.
- Print mode exits with an error code when the model call fails. JSON mode doesn't ([CLI integration](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/cli-integration.md)).
- This repo is public. PR text can carry instructions for the agent. Give the job a read-only token and no deploy secrets.

## Files that name or depend on Claude Code

| Group                | Files                                                                                                                                                                    | Change                                                                                                            |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Settings             | `.claude/settings.json`                                                                                                                                                  | Replace with `.pi/settings.json`, `.pi/extensions/` and `.pi/agents/`. Delete at the end                          |
| Entry points         | `CLAUDE.md`, `.claude/skills/` (symlinks)                                                                                                                                | Not used by Pi. Delete at the end                                                                                 |
| Hook scripts         | `scripts/agent-stop-check.sh`, `design-md-hook.sh`, `design-review-check.sh` and its test                                                                                | Rename `CLAUDE_PROJECT_DIR`. The logic stays                                                                      |
| Worktrees            | `.gitignore`, `.worktreeinclude`, `prune-worktrees.test.ts`, skills `git-workflow` and `conventional-git`                                                                | Choose a neutral folder, for example `.worktrees/`, or keep the path. Copy the `.worktreeinclude` files by script |
| Path lists           | `scripts/sensitive-files.txt` (CODEOWNERS after #131), `ci-changed-code.sh` and its test, `check-comments.ts`, `.dockerignore`, `.prettierignore`, `stryker.config.json` | Add `.pi`. Remove `.claude` at the end                                                                            |
| Skill words          | 8 files with "Skill tool": in `atdd`, `diagnose`, `implement-spec` (2), `retro`, `tdd`, `to-spec`, `wayfinder`                                                           | "Load the skill `x`"                                                                                              |
| Hook words           | `design-review` ("Stop hook")                                                                                                                                            | Name the new check                                                                                                |
| `CLAUDE.md` mentions | `retro`, `setup-matt-pocock-skills`, `writing-for-agents`                                                                                                                | Low priority. Upstream skills are kept as published                                                               |
| Docs                 | `README.md`, `docs/software-factory.md`, `docs/agents/issue-tracker.md` (slash commands)                                                                                 | Name Pi, the extension and `/skill:` commands                                                                     |
| No change            | `scripts/check-commit-trailers.sh` and its test, `conventional-git/evals/evals.json`                                                                                     | They guard against AI trailers. Keep them                                                                         |

`pnpm lint` will also check TypeScript in `.pi/`. `tsconfig.json` doesn't include that folder, so the ticket must add it or lint may fail (not tested).

## Migration options

| Option                               | Good                                                                                 | Bad                                                                                       |
| ------------------------------------ | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| **A. In stages (recommended)**       | Each step can be undone. You compare cost and quality on real work before the switch | Two setups for a few weeks                                                                |
| **B. Switch at once**                | One setup, least work in total                                                       | Guards, subagents, models and container all change together. A failure is hard to trace   |
| **C. Pi without a subagent package** | No third-party code. Smallest setup                                                  | You start each role by hand. `implement-spec`, `diagnose` and `code-review` need new text |

**Recommendation: A.** Finish #131, build the container, add the guard, then do one Bug or Ticket with Pi. Switch when that PR passes the same checks with no lost guard. If you don't accept `pi-subagents` after you read its code, use C with Pi's example extension.

## Decisions for the owner

1. **Which option?** A, in stages.
2. **Does #131 come first?** Yes. Pi has fewer local guards, so the GitHub rules must be real before the switch.
3. **Machine account or GitHub App?** Keep the machine account from #131. Pi works with both.
4. **Which subagent package?** `pi-subagents`, pinned to an exact version, after a code review.
5. **Is it acceptable to lose the auto mode check?** Yes, but only inside a container that has no owner credentials.
6. **Where does Pi run?** A plain container: on the 8 GB server for one session, on the Mac for more.
7. **How do you pay for models?** API keys with a spend limit. Add a ChatGPT plan if you have one. No Claude plan login in Pi.
8. **Which models?** Start with the table in section 6. Change it after the trial.
9. **Who may allow fewer tests?** Only the owner, enforced on GitHub.
10. **Keep the Claude files after the switch?** Delete them, so that there is one source for each rule.

## Proposed tickets (draft)

1. **Finish #131 and its bot tests.** This proves that the agent account can't merge.
2. **Enforce `tests-reduced` on GitHub.** The workflow accepts the label only from the owner. No dependency.
3. **Agent container with Pi.** Pinned Pi and `pi-subagents`, firewall, agent credentials only. After 1.
4. **Guard and hook extension in `.pi/`.** Deny rules, stop checks, `DESIGN.md` lint, worktree clean-up. Register it for all subagents. Add `.pi` to CODEOWNERS and the path lists. Test each block in the main session, a foreground subagent and a background one. After 1.
5. **Roles and models.** Agent files for implementer, reviewer and search; spend limits. After 3 and 4.
6. **Neutral words in skills and docs.** "Load the skill", worktree folder, `.worktreeinclude` script. Works for both tools. No dependency.
7. **Trial.** One Bug or Ticket from start to PR with Pi. Write down the cost, the time and what failed. After 2, 5 and 6.
8. **Switch.** Delete `.claude/` and `CLAUDE.md`, update `README.md` and `docs/software-factory.md`, and uninstall the Claude GitHub app if it is there. After 7 and the owner's yes.

## Not confirmed

- Anything that needs Pi to run: the guard in each kind of subagent, the stop check in print mode, and how well the skills work with other models.
- That "Restrict updates" stops a merge by the agent account (#131, step 8).
- Whether the Claude GitHub app is installed.
- Which plans the owner has, and whether the Claude API credits may be spent through a third-party tool.
- Pi's memory use, and how `sbx/pi` works with this repo's tests.
- The code of `pi-subagents` and `pi-web-access`. I read the docs and a few source files, not all of it.
