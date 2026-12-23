# Research: move agents from Claude Code to Pi (issue #116)

Researched 2026-12-23 against primary sources. Each claim has its source next to it. "Not confirmed" means that no primary source said it, or that it needs a test. Pi was read, not installed or run. So "works" means "the docs or the source say so".

This note builds on two notes from #105, on branch `docs/105-agent-github-identity`: `docs/research/agent-github-identity.md` and `docs/research/agent-sandbox.md`. It also builds on open PR #131, which sets up an agent account and code-owner review.

## Answer

**Move fully to Pi, with Claude as its default model.** Claude runs the main session and writes and reviews all code. OpenAI models do side work, and take over when Claude stops. At the switch, `.claude/`, `CLAUDE.md` and the Claude Code install are deleted.

- **Payment:** subscriptions only, no API key. Sign in to the Claude plan and the ChatGPT plan inside Pi (section 6).
- **Billing risk:** Claude in Pi probably costs extra per token, on top of the plan. The sources conflict, so test this first.
- **Account risk:** Anthropic prohibits tools that misrepresent their identity, and Pi sends a Claude Code identity with a plan login. No page we found names Pi.
- **Subagents:** Pi has none built in. Use `pi-subagents`, pinned to 0.91.0 (section 2).
- **Works as is:** `AGENTS.md`, all 23 skills, `gh` and `git`, all CI jobs and all GitHub rules.
- **Needs a change:** the hooks and deny rules (one Pi extension replaces them), and text that names Claude Code.
- **Lost for every role: the auto mode check.** Nothing reviews a command before it runs. So the container and the GitHub rules matter more than today.
- **Order:** block merges by the agent account, build the container and the extension, try one real ticket, then switch. The trial doesn't have to wait for the merge of #131.
- **Biggest trap:** a guard extension doesn't load in foreground subagents unless you register it for them (section 3).

## Which project "Pi" is

| Fact        | Value                                                                                                                                                     |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository  | [earendil-works/pi](https://github.com/earendil-works/pi). The old `badlogic/pi-mono` address redirects there                                             |
| Package     | [`@earendil-works/pi-coding-agent`](https://www.npmjs.com/package/@earendil-works/pi-coding-agent). The old `@mariozechner/pi-coding-agent` is deprecated |
| Version     | 1.11.0, released 2026-12-21, commit `968e938`. Version 1.0.0 came out on 2026-10-01                                                                       |
| Maintainers | Earendil, MIT licence. The package author is Mario Zechner; the npm maintainers are `badlogic`, `mitsuhiko` and `rwachtler`                               |
| Needs       | Node 22.19 or newer. This repo uses Node 24 (`package.json`)                                                                                              |

Pi "ships with powerful defaults but skips features like sub-agents and plan mode" ([README](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/README.md)). You add features with **extensions**: TypeScript files that run inside Pi. Pi moves fast: 11 minor releases in under 3 months. Pin the version.

## 1. Instructions and skills

**`AGENTS.md` works as is.** In each folder Pi loads the first file that exists: `AGENTS.override.md`, `AGENTS.md`, then `CLAUDE.md` ([resource-loader.ts](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/src/core/resource-loader.ts)).

- Our `CLAUDE.md` holds only `@AGENTS.md`. Pi never reads it, because `AGENTS.md` comes first. So nothing is lost when we delete it.
- For a worktree inside the main checkout (`.claude/worktrees/…`), the same file skips the main checkout's copy. So the rules load once.

**The skills work where they are.** The real files are in `.agents/skills/`. Each entry in `.claude/skills/` is a symlink to them. Pi reads `.agents/skills/` itself ([skills](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/skills.md)). It doesn't need `.claude/skills/`.

| What our skills use                                             | In Pi                                                                                                             |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `name`, `description` (all 23)                                  | Supported. All are under the limits (64 and 1024 characters)                                                      |
| `disable-model-invocation` (7 skills, such as `implement-spec`) | Supported. The model can't see the skill; you start it                                                            |
| `allowed-tools` (`conventional-git`)                            | "Parsed but ignored by Pi". No loss: Pi doesn't ask for approval anyway                                           |
| "Call the Skill tool with `tdd`" (8 files)                      | Pi has no Skill tool. The model reads `SKILL.md` with the `read` tool. Change the words to "load the skill `tdd`" |
| "Start a fresh subagent", "background agent"                    | Needs the subagent package (section 2)                                                                            |
| `/to-spec`, `/wayfinder`                                        | The command is `/skill:to-spec`. A prompt template or extension command could give the short name                 |

**Trust:** Pi loads `.agents/skills` and `.pi/` only after you trust the folder. In non-interactive modes it skips them unless you pass `--approve` or saved the decision before ([security](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/security.md)). A saved decision for the repo root also covers worktrees below it.

**Web research:** the built-in tools are `read`, `bash`, `edit`, `write`, `grep`, `find` and `ls` ([CLI](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/cli.md)). There is no web search tool. The `research` skill needs `curl` or an extension, for example [pi-web-access](https://github.com/nicobailon/pi-web-access) (not reviewed). `design-review` uses Playwright scripts, so it needs nothing new.

## 2. Subagents

Pi has no built-in subagents. The choices:

| Choice                                                                                                                                               | Background runs                                                    | Fits our rules                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| [Example extension](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/examples/extensions/subagent/README.md) in Pi's own repo | No. The main agent waits                                           | Partly. Each subagent is a new `pi` process with a fresh context. At most 8 tasks, 4 at once |
| [`pi-subagents`](https://github.com/nicobailon/pi-subagents) 0.91.0, MIT                                                                             | Yes, and it wakes the main agent                                   | Yes. Fresh context, worktrees, a model per role, steer, resume and stop                      |
| Our own extension                                                                                                                                    | We must write it: start, status, wake-up, continue, stop, clean-up | Yes, but it repeats what the package has                                                     |
| No package: you start one Pi session per role                                                                                                        | You do it by hand, for example tmux                                | Only for small work. `implement-spec` would not run by itself                                |

**Recommendation: `pi-subagents`, pinned to 0.91.0 (commit `5d9cde8`).** It covers all six needs: background runs, wake-up at the end, fresh context, worktrees, a model per role, and a guard in every child. The risk: it is third-party, before 1.0, and one person wrote most of it. It runs with your full rights. Read its code before you install it, and the diff before each update. If you reject it, write our own extension from Pi's example. Use only its native Pi agents.

How the rules in `AGENTS.md` map to `pi-subagents` ([agents](https://github.com/nicobailon/pi-subagents/blob/5d9cde8aec8f0ab44a4716f9b0ee2d4c9af2ffb0/docs/agents.md), [workflows](https://github.com/nicobailon/pi-subagents/blob/5d9cde8aec8f0ab44a4716f9b0ee2d4c9af2ffb0/docs/workflows.md), [configuration](https://github.com/nicobailon/pi-subagents/blob/5d9cde8aec8f0ab44a4716f9b0ee2d4c9af2ffb0/docs/configuration.md)):

| Our rule                                       | In `pi-subagents`                                                                                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| The main session orchestrates                  | The main Pi session has the `subagent` tool                                                                                                       |
| One subagent implements                        | An agent file, for example `.pi/agents/implementer.md`, with its own model and tools                                                              |
| A fresh subagent reviews                       | Set `context: "fresh"`, or `defaultSubagentContext: "fresh"` for all. Leave `edit` and `write` out of the reviewer's tools. It still needs `bash` |
| A subagent doesn't hand work on                | The default. A child gets the `subagent` tool only if its file lists it                                                                           |
| Each implementer has its own worktree          | `worktree: true`, or our own `git worktree` steps. Keep ours: the package's default folder and branch names differ from `git-workflow`            |
| Files from `.worktreeinclude` in each worktree | Copied automatically today. With Pi, a script must do it (`worktreeSetupHook`, or a line in `git-workflow`)                                       |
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

### Auto mode check: lost for every role

In auto mode, "a classifier model reviews actions before they run and blocks the ones it judges risky". It also checks subagents, and it "does not guarantee safety" ([permission modes](https://code.claude.com/docs/en/permission-modes)). Pi has nothing like it, for the main session or for subagents. What takes its place:

1. A container with only the agent's credentials (section 5). This limits the damage, not the action. **It is now a requirement, not an extra.**
2. The GitHub rules from #131. Test them before the first real run.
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

In `pi-subagents`, foreground subagents "never load the parent's ambient extensions". So a guard in `.pi/extensions/` protects the main session and background subagents, but not foreground ones. The package documents a fix that fails closed: register the guard as a required extension ([Keep a guard in every child](https://github.com/nicobailon/pi-subagents/blob/5d9cde8aec8f0ab44a4716f9b0ee2d4c9af2ffb0/docs/agents.md#keep-a-guard-in-every-child)). Add `requireForAllRunners: true`: then the package refuses agents that can't load the guard. Test the guard with a harmless blocked command in the main session, a foreground subagent and a background subagent.

An agent can still edit the guard in its own checkout. That is also true of `.claude/settings.json` today. Add `/.pi/` to CODEOWNERS so that such a change can't merge without the owner.

## 4. GitHub identity

**Works as is.** Pi needs no GitHub integration. It runs `gh` and `git` through `bash` with the environment of the Pi process. #131 uses a machine account (a second GitHub user) with a 90-day classic token and an SSH key. Put both in the agent container only, as #131 step 5 says. Nothing in that setup names Claude.

- If you choose the GitHub App instead, its token lasts 1 hour (#105 note, section 1). Use the `gh` wrapper and git credential helper from that note. Pi can also set variables for each command ([bash-spawn-hook.ts](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/examples/extensions/bash-spawn-hook.ts)).
- A variable in Pi's environment is visible to every command the agent runs. The limits must come from the token's rights and the GitHub rules.
- #131 lists a gap that applies to Pi too: the agent account can push a workflow that reads the Dokploy secrets before review.

### What the trial needs from #131

PR #131 is still open. **The trial doesn't have to wait for its merge.** It does need the agent account, because with the owner's token Pi would have fewer guards than today. Do this first:

1. **Steps 1 to 5:** the agent account and its credentials. The PR says "at any time".
2. **Step 6.3:** the ruleset "main: only the owner merges" (Restrict updates). It is separate from the other rulesets, and the PR's own order applies it before the merge.
3. **Step 8, tests 1 to 3, as the agent account:** a branch push works, a push to `main` fails, and a merge fails when the checks are green. If the merge works, stop: don't start the trial.

Leave 6.1 and 6.2 for the merge of #131. Code-owner review has no effect until `CODEOWNERS` is on `main`.

**Risk until #131 merges:** the old label gate still runs ([workflow](../../.github/workflows/owner-approval.yml)). The agent account can write to the repo, so it could add the owner's approval label itself. Then the label doesn't prove that the owner looked. The agent account still can't merge, so read the full diff of each trial PR. `scripts/sensitive-files.txt` also doesn't list `.pi/` yet.

## 5. Sandbox

The #105 recommendation holds: a **plain container**. Pi says the same: running all of Pi in a container, VM or sandbox "is usually the strongest practical option" ([security](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/security.md)).

| Option in `agent-sandbox.md`        | With Pi                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Plain container (recommended)       | Pi documents [a Dockerfile](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/containerization.md) on Node 24. Add pnpm, `gh`, tmux and the Playwright browsers. Keep `~/.pi/agent` in a named volume; don't mount the owner's. Use the firewall script from `agent-sandbox.md` and allow only OpenAI, Anthropic, npm and GitHub        |
| Docker Sandboxes                    | **Changed since that note.** Docker now publishes [`sbx/pi`](https://hub.docker.com/r/sbx/pi), but its way to keep a login outside the sandbox needs an API key or a token made with Claude Code. Both are excluded. Docker's [agent list](https://docs.docker.com/ai/sandboxes/agents/) still doesn't name Pi. The kit trusts the workspace and asks no questions |
| T3 Code (phone and browser control) | [Supports Pi](https://github.com/pingdotgg/t3code/blob/main/docs/user/providers-pi.md) 0.84.3 and later. Its "Supervised" mode asks before commands and edits. Its auto mode doesn't work with Pi                                                                                                                                                                  |

Install the subagent package when you build the image, and make `~/.pi/agent/extensions` read-only. The sizing in `agent-sandbox.md` should hold, because tests use most of the memory. Pi's own memory use is not measured.

### Credentials in the container

The container holds the agent's GitHub credentials (section 4) and two plan logins, Claude and ChatGPT. There is no API key.

**Where they are:** Pi keeps both logins in one file, `~/.pi/agent/auth.json`, with mode `0600` ([source](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/src/core/auth-storage.ts)). Each login has a short-lived access token and a refresh token. Pi renews them by itself and writes the new ones to the file ([subscriptions](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/subscriptions.md)).

1. **Keep `~/.pi/agent` in a named volume** that only this container uses. It must be writable, or Pi can't save renewed tokens. The logins then survive a rebuild.
2. **Sign in inside the container.** Claude offers "Copy code login (headless)". For ChatGPT, paste the final address from the browser into Pi.
3. **Don't mount or copy the host's file** ([containerization](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/containerization.md)). A mount exposes the owner's own logins. With a copy, two places renew the same login, and one may lose it (my reading).

**Risk:** agent commands run as the same user, so they can read both logins. A stolen refresh token works until you revoke it. With no auto mode check, nothing reviews such a command. The firewall helps, but a post to GitHub must stay open. Limit the damage: a low usage-credit limit in Claude, and a weekly limit for Pi in ChatGPT (**Settings > Usage > App limits**). To revoke, use the account settings at Claude and ChatGPT: Pi's `/logout` only deletes the local copy.

## 6. Models and payment

The owner's decision: Claude is Pi's default model, and it writes and reviews all code. Other models do side work. Payment is by subscription login only: no API key of any kind.

### Models for each role

| Role                                                      | Model                                                   | When Claude stops |
| --------------------------------------------------------- | ------------------------------------------------------- | ----------------- |
| Main session (Pi's default)                               | `claude-sonnet-5-6`                                     | `gpt-6.2-sol`     |
| Implementer                                               | `claude-sonnet-5-6`; `claude-opus-5-6` for hard tickets | `gpt-6.2-sol`     |
| Reviewer, always with a fresh context                     | `claude-opus-5-6`                                       | `gpt-6.2-sol`     |
| Side work: search; second review of a risky PR (optional) | `gpt-6.1-terra`; `gpt-6.2-sol`                          | Same              |

Set `defaultProvider` to `anthropic` and `defaultModel` in `.pi/settings.json` ([settings](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/settings.md)). Each subagent gets its model in its agent file. These are proposals: no model was compared on this repo. Issue #135 (evals for skills) could compare them.

### Paying for Claude: the plan login inside Pi

Run `/login`, choose **Anthropic (Claude Pro/Max)**, and sign in. An API key was considered and rejected by the owner. The [`pi-claude-code`](https://github.com/earendil-works/pi-claude-code) extension is out too, because it needs the Claude Code program.

**Risk 1, billing: each token may cost extra, on top of the plan.** The sources conflict, so what pays is not confirmed. Most of the evidence points to extra cost:

| Source                                                                                                                                                               | What it says                                                                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [Pi 1.11.0 warning](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/src/modes/interactive/interactive-mode.ts), same on `main` on 2026-12-23 | "draws from extra usage and is billed per token, not your Claude plan limits"                                        |
| [Pi's maintainer](https://github.com/earendil-works/pi/issues/6979), 23 July 2026                                                                                    | Plans in third-party tools are "only allowed via extra credits". The user in that issue saw only pay-per-use charges |
| User reports, July to September 2026 ([#3808](https://github.com/earendil-works/pi/issues/3808), [#9838](https://github.com/earendil-works/pi/issues/9838))          | With no extra usage left, Claude refuses: "You're out of extra usage"                                                |
| [Login article](https://support.claude.com/en/articles/13189465-log-in-to-your-claude-account)                                                                       | Anthropic "reserves the right" to charge usage credits instead of the plan                                           |
| [Agent SDK article](https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan), update of 15 June 2026                          | The other way: "third-party app usage still draw from your subscription limits"                                      |

Anthropic now calls extra usage "usage credits": you pay standard API rates, up to a monthly limit that you set ([usage credits](https://support.claude.com/en/articles/12429409-extra-usage-for-paid-claude-plans)). The monthly API credits of Max and Ultra don't pay for it (same article).

**Risk 2, account: Anthropic may act against this use.** The login article allows "certain third-party tools" at Anthropic's discretion, for subscribers who turned on usage credits. It prohibits tools that "misrepresent their identity to Anthropic's servers" or "attempt to route third-party traffic against subscription limits", and says that this "may be enforced against". With a plan login, Pi sends a `claude-cli` user agent and the text "You are Claude Code" ([source](https://github.com/earendil-works/pi/blob/v1.11.0/packages/ai/src/api/anthropic-messages.ts)). No Anthropic page we found names Pi as allowed or forbidden.

- Some users change Pi's prompt so that the plan pays. **Don't do that:** it works around Anthropic's check.
- The login can also stop working without notice. In November 2026 Claude refused Pi's requests for one model until Pi was updated ([#11989](https://github.com/earendil-works/pi/issues/11989)).

**Control the cost:** in Claude, **Settings > Usage**, set a low monthly limit for usage credits and leave auto-reload off. Pi's `/session` and `/subagent-cost` show estimates ([observability](https://github.com/nicobailon/pi-subagents/blob/5d9cde8aec8f0ab44a4716f9b0ee2d4c9af2ffb0/docs/observability.md#usage-and-cost-accounting)). The usage page shows what you really used.

### Paying for OpenAI: the ChatGPT plan

Run `/login openai` and choose **Sign in with ChatGPT**. It works with Go, Plus, Pro and Business ([Pi subscriptions](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/subscriptions.md)). OpenAI lists Pi under "Open-source integrations", and use counts toward the plan's limits ([Sign in with ChatGPT](https://learn.chatgpt.com/docs/sign-in-with-chatgpt)). Check the models with `/model` after you sign in.

- **Limits:** on Plus, about 17–180 messages per five hours with GPT-6.2 Sol, and weekly limits may apply ([pricing](https://learn.chatgpt.com/docs/pricing)). Pro has a weekly limit only ([Pro tiers](https://help.openai.com/en/articles/9793128-about-chatgpt-pro-plans)).
- **No extra cost:** credit use by other apps is "off by default" in **Settings > Usage**. Leave it off ([help](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites)).

### When Claude stops: plan limit, spending limit or refused login

The fallback is `gpt-6.2-sol` through the ChatGPT login:

1. Main session: change it with `/model`.
2. Subagents: change `subagents.agentOverrides.<name>.model` in `.pi/settings.json`. `pi-subagents` doesn't change the model by itself; it returns the provider's error ([models](https://github.com/nicobailon/pi-subagents/blob/5d9cde8aec8f0ab44a4716f9b0ee2d4c9af2ffb0/docs/models.md)).
3. A continued subagent keeps its old model. So start a new one in the same worktree, and tell it to read the commits so far.

If only the budget is short, move the main session first, so that Claude keeps writing and reviewing the code.

## 7. CI and the Claude GitHub app

**No CI job needs an agent.** None of the 7 files in `.github/workflows/` names Claude, Anthropic or an agent. They run checks, tests and deploys.

**The Claude GitHub app does nothing visible here.** On the newest commit of 7 recent PRs (#117 to #150), only `github-actions` and `netlify` have check suites. The newest 100 issue and PR comments are from the owner's account and `github-actions[bot]`. There are no review comments in the repo. Local sessions open the PRs with the owner's account. Not confirmed: whether the app is installed. The owner can look in **Settings → GitHub Apps**. If it is there, removing it should change nothing in CI.

**Don't add an agent to CI for now.** For CI, OpenAI recommends API keys ([auth](https://learn.chatgpt.com/docs/auth)), which are excluded. This repo is also public: PR text can carry instructions for the agent.

## Files that name or depend on Claude Code

| Group                | Files                                                                                                                                                                    | Change                                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| Settings             | `.claude/settings.json`                                                                                                                                                  | Replace with `.pi/settings.json`, `.pi/extensions/` and `.pi/agents/`. Delete at the end         |
| Entry points         | `CLAUDE.md`, `.claude/skills/` (symlinks)                                                                                                                                | Not used by Pi. Delete at the end                                                                |
| Hook scripts         | `scripts/agent-stop-check.sh`, `design-md-hook.sh`, `design-review-check.sh` and its test                                                                                | Rename `CLAUDE_PROJECT_DIR`. The logic stays                                                     |
| Worktrees            | `.gitignore`, `.worktreeinclude`, `prune-worktrees.test.ts`, skills `git-workflow` and `conventional-git`                                                                | Move to a neutral folder, for example `.worktrees/`. Copy the `.worktreeinclude` files by script |
| Path lists           | `scripts/sensitive-files.txt` (CODEOWNERS after #131), `ci-changed-code.sh` and its test, `check-comments.ts`, `.dockerignore`, `.prettierignore`, `stryker.config.json` | Add `.pi`. Remove `.claude` at the end                                                           |
| Skill words          | 8 files with "Skill tool": in `atdd`, `diagnose`, `implement-spec` (2), `retro`, `tdd`, `to-spec`, `wayfinder`                                                           | "Load the skill `x`"                                                                             |
| Hook words           | `design-review` ("Stop hook")                                                                                                                                            | Name the new check                                                                               |
| `CLAUDE.md` mentions | `retro`, `setup-matt-pocock-skills`, `writing-for-agents`                                                                                                                | Low priority. Upstream skills are kept as published                                              |
| Docs                 | `README.md`, `docs/software-factory.md`, `docs/agents/issue-tracker.md` (slash commands)                                                                                 | Name Pi, the extension and `/skill:` commands                                                    |
| No change            | `scripts/check-commit-trailers.sh` and its test, `conventional-git/evals/evals.json`                                                                                     | They guard against AI trailers. Keep them                                                        |

`pnpm lint` will also check TypeScript in `.pi/`. `tsconfig.json` doesn't include that folder, so the ticket must add it or lint may fail (not tested).

## Migration options

| Option                                    | Good                                                                                       | Bad                                                                                       |
| ----------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| **A. Full move, in stages (recommended)** | Each step can be undone. You learn who pays for Claude, and the quality, before the switch | Two setups for a few weeks                                                                |
| **B. Full move at once**                  | One setup, least work in total                                                             | Guards, subagents, models and container all change together. A failure is hard to trace   |
| **C. Pi without a subagent package**      | No third-party code. Smallest setup                                                        | You start each role by hand. `implement-spec`, `diagnose` and `code-review` need new text |

**Recommendation: A.** Test the Claude login and its billing first. Then build the Pi setup next to the old one, do one Bug or Ticket with only Pi, then switch when that PR passes the same checks with no lost guard. **The way back:** do the switch in one commit, so that `git revert` undoes it.

## Decisions for the owner

1. **Do you accept charges per token for Claude in Pi, and up to what amount a month?** Decide after the login test in ticket 7. If not, `gpt-6.2-sol` takes the Claude roles.
2. **Which option?** A, in stages.
3. **Does #131 come first?** Not its merge. The trial needs only the agent account (steps 1 to 5) and a tested merge block (step 6.3). Merge #131 before the switch.
4. **Machine account or GitHub App?** Keep the machine account from #131. Pi works with both.
5. **Which subagent package?** `pi-subagents` 0.91.0, after a code review.
6. **Is it acceptable to lose the auto mode check for every role?** Yes, but only inside a container with no owner GitHub credentials, and after the merge block is tested.
7. **Where does Pi run?** A plain container: on the 8 GB server for one session, on the Mac for more.
8. **How do you pay for models?** Decided: the Claude plan login and the ChatGPT plan login, both inside Pi. No API key. This carries the billing and account risks in section 6.
9. **Which models?** Decided: Claude is the default, and writes and reviews all code. Proposal: Sonnet 5.6 for the main session and the implementer, Opus 5.6 for the reviewer. The fallback is `gpt-6.2-sol`.
10. **Who may allow fewer tests?** Only the owner, enforced on GitHub.

## Proposed tickets (draft)

1. **Agent account and merge block.** #131 steps 1 to 5 and 6.3, then tests 1 to 3 of step 8. This is the owner's work. No dependency; #131 can stay open.
2. **Enforce `tests-reduced` on GitHub.** The workflow accepts the label only from the owner. No dependency.
3. **Agent container with Pi.** Pinned Pi and `pi-subagents`, firewall, the agent's GitHub credentials, and a writable named volume for the two plan logins. No API key. You can build it now; adding the GitHub credentials needs 1.
4. **Guard and hook extension in `.pi/`.** Deny rules, stop checks, `DESIGN.md` lint, worktree clean-up. Register it for all subagents. Add `.pi` to the sensitive paths (`CODEOWNERS` after #131) and the path lists. Test each block in the main session, a foreground subagent and a background one. No dependency.
5. **Roles, models and payment.** Claude as the default model. Agent files for implementer, reviewer, search and second review. Set the spending limits at Claude and ChatGPT. Test the change to `gpt-6.2-sol`. After 3, 4 and part A of 7.
6. **Neutral words in skills and docs.** "Load the skill", worktree folder, `.worktreeinclude` script. No dependency.
7. **Trial.** Part A comes first, right after 3 and before the other trial work.
   - **Part A, login and billing:** in Claude, set a low monthly limit for usage credits, with auto-reload off. Note the plan usage and the usage-credit amount. Sign in to the Claude plan in Pi, with Pi's normal prompt. Run one small task. Read both numbers again and write down which one moved. The error "You're out of extra usage" also shows that the plan doesn't pay.
   - **Stop if** the login or the request is refused, or if there are charges per token that the owner doesn't accept. The owner then decides.
   - **Part B, real work:** one Bug or Ticket from start to PR. Write down the plan usage and charges, the time and what failed. After 1 to 6.
8. **Switch.** Merge #131 first. First finish or remove the worktrees in `.claude/worktrees/`. Then, in one commit: delete `.claude/` and `CLAUDE.md`, and update `README.md` and `docs/software-factory.md`. Then uninstall Claude Code and the Claude GitHub app if it is there. After 7 and the owner's yes.

## Not confirmed

- Anything that needs Pi to run: the guard in each kind of subagent, the stop check in print mode, and how well the skills work with other models.
- That "Restrict updates" stops a merge by the agent account (#131, step 8).
- What pays for Claude in Pi: the plan or usage credits. Part A of ticket 7 tests it. Anthropic can change it later.
- Whether Anthropic accepts Pi with a plan login, and whether the login works with usage credits turned off.
- Which plans the owner has, so also the exact limits.
- Pi's memory use, and how `sbx/pi` works with this repo's tests.
- The code of `pi-subagents` and `pi-web-access`. I read the docs and a few source files, not all of it.
