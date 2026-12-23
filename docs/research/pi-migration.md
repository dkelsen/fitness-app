# Research: move agents from Claude Code to Pi (issue #116)

Researched 2026-12-23 against primary sources. Each claim has its source next to it. "Not confirmed" means that no primary source said it, or that it needs a test. Pi was read, not installed or run. So "works" means "the docs or the source say so".

This note builds on two notes from #105, on branch `docs/105-agent-github-identity`: `docs/research/agent-github-identity.md` and `docs/research/agent-sandbox.md`. It also builds on open PR #131, which sets up an agent account and code-owner review.

## Answer

**Move only the main session to Pi. Claude Code stays: it writes and reviews the code.** Pi runs an OpenAI model on the ChatGPT plan. It starts the official `claude -p` on the Claude plan, in the ticket's worktree, with Bash allowed (section 2). No API keys.

- **Do it in stages:** block merges by the agent account, put both tools in a container, write the launcher, try one real ticket, then switch. The trial doesn't have to wait for the merge of #131.
- **Stays as it is:** `AGENTS.md`, `CLAUDE.md`, `.claude/`, all 23 skills, all CI jobs and GitHub rules. The hooks and deny rules still cover the Claude roles, and auto mode works there too.
- **New:** a small launcher and a small guard, both for the Pi main session. `pi-subagents` isn't needed.
- **Lost:** the auto mode check on the main session's own commands, and a second vendor's view in reviews.
- **Main limit:** most tokens now count against the Claude plan (section 6).
- **Biggest trap:** `claude -p` reads `AGENTS.md` as a main session and may delegate its work. Each role needs its own instructions.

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
| "Start a fresh subagent", "background agent"                    | Needs the launcher (section 2)                                                                                    |
| `/to-spec`, `/wayfinder`                                        | The command is `/skill:to-spec`. A prompt template or extension command could give the short name                 |

None of the skills that another skill calls is hidden from the model.

**Trust:** Pi loads `.agents/skills` and `.pi/` only after you trust the folder. In non-interactive modes it skips them unless you pass `--approve` or saved the decision before ([security](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/security.md)). A saved decision for the repo root also covers worktrees below it.

**Web research:** the built-in tools are `read`, `bash`, `edit`, `write`, `grep`, `find` and `ls` ([CLI](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/cli.md)). There is no web search tool. The `research` skill needs `curl` or an extension, for example [pi-web-access](https://github.com/nicobailon/pi-web-access) (not reviewed). `design-review` uses Playwright scripts, so it needs nothing new.

## 2. Roles: how Pi starts Claude

The owner's decision for now:

| Role                        | Runs in                                  | Paid by      |
| --------------------------- | ---------------------------------------- | ------------ |
| Main session (orchestrator) | Pi, with an OpenAI model                 | ChatGPT plan |
| Implementer and reviewers   | The official, unmodified Claude Code CLI | Claude plan  |

**So this doesn't drop Claude Code. Only the main session moves to Pi.**

### Three ways to start Claude

|                                         | a. Our own launcher runs `claude -p` | b. `pi-subagents` adapters                                                  | c. Own runner profile in `pi-subagents`                                               |
| --------------------------------------- | ------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Runs tests                              | Yes, Claude has Bash                 | No. The writer has no Bash, so Pi must run the tests and send failures back | Yes                                                                                   |
| Our rules, skills, hooks and deny rules | All load                             | None. The adapter leaves out project settings                               | All load                                                                              |
| Auto mode                               | Yes                                  | No. Fixed modes: `plan` or `acceptEdits`                                    | Yes                                                                                   |
| Continue with review feedback           | Yes, `--resume`                      | No. It saves no session                                                     | Only through our own script, because `command` and `args` are fixed in the agent file |
| Background and wake-up                  | We write it (small)                  | Built in                                                                    | Built in                                                                              |
| Third-party code                        | None                                 | `pi-subagents`                                                              | `pi-subagents`                                                                        |

**Recommendation: a.** It keeps nearly all of today's behaviour for the roles that write and check code. In (b), each test failure needs a new Claude run that remembers nothing. (c) works by the docs: `runner.type: external-cli` "runs any local executable" ([agents](https://github.com/nicobailon/pi-subagents/blob/5d9cde8aec8f0ab44a4716f9b0ee2d4c9af2ffb0/docs/agents.md)). But it still needs our script, plus a package. Use (c) only if our background code turns out to be hard.

**`pi-subagents` is not needed under (a).** You then have no third-party code with full rights. You lose its status screen and its OpenAI subagents.

### How the launcher works

Two small parts: a script, for example `scripts/claude-role.sh`, and a Pi extension tool that starts it. This is a sketch from the docs, not tested:

```sh
# Implementer, in the ticket's worktree. The task comes on stdin.
claude -p --model opus --permission-mode auto --permission-prompts none \
  --append-system-prompt-file <role file> --output-format json

# Same implementer again, with the review findings on stdin
claude -p --resume <session_id> --model opus --permission-mode auto --permission-prompts none \
  --append-system-prompt-file <role file> --output-format json

# Reviewer: a new session each time
claude -p --model opus --permission-mode dontAsk --disallowedTools "Edit" "Write" "NotebookEdit" \
  --allowedTools "Bash(gh issue view *)" "Bash(gh pr view *)" "Bash(pnpm exec playwright test --list*)" \
  --append-system-prompt-file <role file> --output-format json
```

What the official docs say about `claude -p` ([headless](https://code.claude.com/docs/en/headless), [permission modes](https://code.claude.com/docs/en/permission-modes), [CLI](https://code.claude.com/docs/en/cli-reference)):

| Question                                              | Answer                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Does it load `CLAUDE.md`, skills, settings and hooks? | Yes, as an interactive session does, unless you pass `--bare`. Don't use `--bare`: it also doesn't use the plan login. Project hooks run with no trust question                                                                                                                                                                           |
| Do deny rules apply?                                  | Yes, "in every mode"                                                                                                                                                                                                                                                                                                                      |
| Which mode without a person?                          | With no flag it starts in Manual, and calls that need approval are denied. `auto`, `dontAsk` and `acceptEdits` all work. Auto mode is on all plans and needs a recent model, such as Opus 5.6                                                                                                                                             |
| What happens on a denied call?                        | Claude is told, and continues with other work. The final JSON lists it in `permission_denials`. After many blocks, Claude keeps working but blocked calls stay blocked. So the launcher must show denials to the main session                                                                                                             |
| Structured output?                                    | `--output-format json` gives the result, `session_id` and usage. `--json-schema` forces a format, for example a review verdict                                                                                                                                                                                                            |
| Continue a session?                                   | `--resume <session_id>`. Pass the permission mode again: a resumed `-p` run doesn't restore it ([hooks](https://code.claude.com/docs/en/hooks))                                                                                                                                                                                           |
| Run in the background?                                | `-p` can't be combined with `--bg`. Pi's `bash` waits for the command, with no default time limit. For true background work, the extension starts the process and calls `pi.sendMessage` with `triggerTurn: true` when it ends ([extensions](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/extensions.md)) |
| Limit a run?                                          | `--max-turns`. Stop it with SIGINT, then SIGTERM                                                                                                                                                                                                                                                                                          |

**Read-only review.** `dontAsk` denies each call that isn't allowed. File reads and read-only `git` commands need no rule. This is a strong limit, not a sandbox: an allowed command can still write. So give each reviewer a clean worktree and check that `git status` is empty after it. `design-review` must write and run Playwright scripts, so its reviewers need auto mode in a worktree that you throw away.

### Traps

- **Claude thinks it is the main session.** `AGENTS.md` tells the main session to delegate all work. Each role file must say: "You are a subagent. Do the task yourself. Don't start other agents."
- **The design-review stop hook fires in the implementer.** It blocks once and asks for the skill. The role file must say: report that a design review is needed. The orchestrator then starts it.
- **The orchestrator's text counts as the user's words.** Auto mode reads "you may do X" in a prompt as approval. A wrong prompt from the OpenAI model can open a block. Keep the hard limits in deny rules and on GitHub.
- **Worktrees.** `claude --worktree` works with `-p` and copies the `.worktreeinclude` files. With `git worktree add`, the launcher must copy them.
- **Prompt on stdin** has a 10 MB limit. A reviewer can read the repo, so send pointers, not the diff.

### What this means for the skills

`implement-spec`, `code-review`, `atdd`, `diagnose` and `design-review` keep their pointers. The main session starts each "fresh subagent" with the launcher. Inside Claude, "call the Skill tool" stays correct. Pi has no such tool, so use words that suit both: "load the skill `x`".

### Same vendor for writing and review

The reviewer still starts with a fresh context, so it doesn't see the implementer's reasoning. What is lost is a second vendor's view: two Claude runs can share the same blind spots. For a risky PR, add one OpenAI review: `pi --print --tools read,grep,find,ls`, with the diff on stdin.

## 3. Guard rails

Pi "does not ask for approval before every tool call" ([security](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/security.md)). So the Pi main session needs its own guard. The Claude roles keep the guards in `.claude/settings.json`: deny rules, hooks and auto mode. Pi's extensions can block a call: the `tool_call` event accepts `{ block: true, reason }` ([extensions](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/extensions.md)).

### Deny rules in `.claude/settings.json`

GitHub state read with `gh api` on 2026-12-23. Both rulesets have an empty bypass list.

| Rule today                             | Enforced by GitHub today?                                                 | After step 6.3 and the merge of #131                               | In Pi                             |
| -------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------ | --------------------------------- |
| `git push*main*`                       | **Yes.** `main` takes changes only through a PR                           | Same                                                               | Optional second layer             |
| `gh pr merge*`, `gh api*/merge*`       | **No.** Agents use the owner's token, which can merge a green PR          | Expected yes, by "Restrict updates". Not tested yet (#131, step 8) | Keep in the extension             |
| `*owner-approved*`, `gh api*statuses*` | Partly. The check is required, but a label starts it                      | Not needed. Code-owner review replaces the label                   | Keep until #131 merges, then drop |
| `*tests-reduced*`                      | **No.** `tests-kept.yml` checks that the label is there, not who added it | **Still no.** The agent account can add labels                     | Keep in the extension             |

`tests-reduced` is the one rule that GitHub never enforces. Fix it on GitHub: let the workflow accept the label only if the owner added it. That works for any agent tool.

The rules match text, so they also block harmless reads. A read-only `gh api` call for commit statuses was denied during this research. An extension can check the command more exactly.

### Auto mode check: kept for Claude, lost for the main session

In auto mode a classifier model reviews actions and blocks the risky ones, but it "does not guarantee safety" ([permission modes](https://code.claude.com/docs/en/permission-modes)). It works in `claude -p`, so the implementer keeps it. Pi has nothing like it, so **the main session's own `bash` calls have no such check**. What takes its place:

1. A `tool_call` extension for the rules above. It should also refuse `claude` commands that don't go through the launcher, such as one with `--dangerously-skip-permissions`.
2. A container with only the agent's credentials (section 5). This limits the damage, not the action.
3. The GitHub rules from #131.
4. A small job: the main session plans, starts roles and reads results. It should edit little.

### Hooks in `.claude/settings.json`

They stay, and they run in `claude -p` ([hooks](https://code.claude.com/docs/en/hooks)).

| Hook                                               | In a Claude role                                                                | For the Pi main session                                                  |
| -------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| After an edit: `design-md-hook.sh`                 | Works                                                                           | Not needed. CI runs `pnpm lint:design`                                   |
| On stop: `agent-stop-check.sh`                     | Works. It does nothing when no tracked file changed, so a reviewer doesn't wait | Not needed. CI runs the same checks                                      |
| On stop: `design-review-check.sh`                  | Blocks once after a UI change (section 2, traps)                                | The main session must start the design review. **CI doesn't check this** |
| On start: `design-review-check.sh --session-start` | Works                                                                           | Not needed                                                               |
| On start: `prune-worktrees.sh`                     | Runs in the background. A short run can end before it finishes                  | Run it from the launcher                                                 |

With the all-OpenAI fallback, Pi needs all of these as an extension: `tool_result` for edits, `agent_before_settle` with `continue: true` for stop, and `session_start`. In `pi-subagents`, foreground subagents "never load the parent's ambient extensions", so you must register the guard for each child ([Keep a guard in every child](https://github.com/nicobailon/pi-subagents/blob/5d9cde8aec8f0ab44a4716f9b0ee2d4c9af2ffb0/docs/agents.md#keep-a-guard-in-every-child)).

An agent can still edit a guard in its own checkout. That is true of `.claude/settings.json` today. Add `/.pi/` and the launcher to CODEOWNERS so that such a change can't merge without the owner.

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

| Option in `agent-sandbox.md`        | With Pi                                                                                                                                                                                                                                                                                                                                |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plain container (recommended)       | Pi documents [a Dockerfile](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/containerization.md) on Node 24. Add pnpm, `gh`, tmux, the Playwright browsers and the Claude Code CLI. Keep `~/.pi/agent` in a named volume; don't mount the owner's                                                         |
| Claude Code dev container           | Use only its firewall script. Replace the allowed hosts: OpenAI, Anthropic (for Claude Code), npm, GitHub                                                                                                                                                                                                                              |
| Docker Sandboxes                    | **Changed since that note.** Docker now publishes [`sbx/pi`](https://hub.docker.com/r/sbx/pi), which keeps the API key outside the sandbox. I found no such support for a ChatGPT login. Docker's [agent list](https://docs.docker.com/ai/sandboxes/agents/) still doesn't name Pi. The kit trusts the workspace and asks no questions |
| Separate macOS user                 | Works, but has no network control                                                                                                                                                                                                                                                                                                      |
| T3 Code (phone and browser control) | [Supports Pi](https://github.com/pingdotgg/t3code/blob/main/docs/user/providers-pi.md) 0.84.3 and later. Its "Supervised" mode asks before commands and edits. Its auto mode doesn't work with Pi                                                                                                                                      |

Pin the versions of Pi and Claude Code in the image, and make `~/.pi/agent/extensions` read-only. The sizing in `agent-sandbox.md` should hold, because tests use most of the memory. Pi's own memory use is not measured.

### Two plan logins in the container

**Risk:** the container holds both plan logins as plain files, and agent commands run as the same user. A bad command or injected text could read them, use up your limits, or send them out.

| Login   | File on Linux                                                                                                                                     |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| ChatGPT | `~/.pi/agent/auth.json`, mode `0600` ([source](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/src/core/auth-storage.ts)) |
| Claude  | `~/.claude/.credentials.json`, mode `0600` ([authentication](https://code.claude.com/docs/en/authentication#credential-management))               |

Mode `0600` stops other users, not the agent. What helps:

1. **Sign in inside the container.** Don't mount the owner's `~/.pi/agent` ([containerization](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/containerization.md)) or `~/.claude`.
2. **Use the firewall.** It limits where a login can go. It doesn't stop a post to GitHub, which must stay open.
3. **Set a weekly limit for Pi** in ChatGPT, under **Settings > Usage > App limits**.
4. **Know how to revoke.** In ChatGPT, disconnect Pi under **Settings > Security and login**. Pi's `/logout` only deletes the local file.
5. **A guard rule for these two paths** is a weak second layer, because it only matches text.

The Gondolin extension (same containerization page) keeps Pi and its login on the host and runs the tools in a small VM. It doesn't protect the Claude login here, because `claude` runs through those tools. Claude's docs give the same warning for their own container: a malicious project can send out the credentials in `~/.claude` ([dev container](https://code.claude.com/docs/en/devcontainer)).

## 6. Models and plans

The owner's decision: pay only with the ChatGPT and Claude plans. No pay-per-use API keys.

### How each plan is used

**ChatGPT plan: sign in inside Pi.** Run `/login openai` and choose **Sign in with ChatGPT**. It works with Go, Plus, Pro and Business ([Pi subscriptions](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/docs/subscriptions.md)). OpenAI lists Pi under "Open-source integrations", and use counts toward the plan's limits ([Sign in with ChatGPT](https://learn.chatgpt.com/docs/sign-in-with-chatgpt)).

**Claude plan: only through the official Claude Code CLI.**

- Signed in with a plan, `claude -p` draws from the plan's limits ([Agent SDK article](https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan)).
- Anthropic's rules don't prevent "an end user from signing in to the unmodified Claude Code binary with their own Claude subscription". Plan limits "assume ordinary, individual usage" ([legal and compliance](https://code.claude.com/docs/en/legal-and-compliance)).
- **Our reading, not a statement by Anthropic:** this use is allowed. No page we read names the case "another agent tool starts `claude -p`".

**Don't sign in to Claude inside Pi.** The "preferred way" for third-party tools is an API key, and tools that "misrepresent their identity to Anthropic's servers" are prohibited ([login article](https://support.claude.com/en/articles/13189465-log-in-to-your-claude-account)). With a plan token, Pi sends a `claude-cli` user agent and the text "You are Claude Code" ([source](https://github.com/earendil-works/pi/blob/v1.11.0/packages/ai/src/api/anthropic-messages.ts)). My reading: that is a risk to the account.

### Models for each role

| Role         | Model                                 | Why                                                                                                             |
| ------------ | ------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Orchestrator | `gpt-6.2-sol` in Pi                   | Pi's default for `openai`. OpenAI suggests it for "everyday coding". Try `gpt-6.3-astra` if planning is weak    |
| Implementer  | Claude Opus 5.6 (`opus`)              | Anthropic: "the recommended starting point for most coding". Use `sonnet` for small tickets to save plan limits |
| Reviewers    | Claude Opus 5.6 (`opus`), new session | Same model as the implementer; a new session gives the fresh view                                               |
| Search work  | Claude Haiku 5.5 (`haiku`), read-only | Small lookups: the orchestrator does them itself                                                                |

Sources: [Claude Code models](https://code.claude.com/docs/en/model-config), [OpenAI models](https://learn.chatgpt.com/docs/models), [Pi defaults](https://github.com/earendil-works/pi/blob/v1.11.0/packages/coding-agent/src/core/model-resolver.ts). These are proposals: no model was compared on this repo. The OpenAI list depends on the account, so check `/model` after you sign in. Issue #135 (evals for skills) could compare them.

### Limits and spend control

**Most tokens now count against the Claude plan**, because Claude writes and reviews. The ChatGPT plan pays only for the main session. Parallel implementers and repeated reviews reach the Claude limit first.

| Plan               | Limits                                                                                                                                                                     | Stop paid extra use                                                                                                                                                                       |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude Pro and Max | A five-hour and a weekly limit, shared by Claude and Claude Code ([help](https://support.claude.com/en/articles/11145838-use-claude-code-with-your-pro-max-or-ultra-plan)) | Turn off usage credits in **Settings > Usage** (same article)                                                                                                                             |
| Claude Ultra       | A weekly limit (same article)                                                                                                                                              | Same                                                                                                                                                                                      |
| ChatGPT Plus       | Estimated local messages per five hours: Sol 17–180, Astra (6.3) 18–150. Weekly limits may also apply ([pricing](https://learn.chatgpt.com/docs/pricing))                  | Credit use by other apps is "off by default" in **Settings > Usage**. Leave it off ([help](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites)) |
| ChatGPT Pro        | A weekly limit, no five-hour limit ([Pro tiers](https://help.openai.com/en/articles/9793128-about-chatgpt-pro-plans))                                                      | Same                                                                                                                                                                                      |

- **Don't set `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` in the container.** Claude Code can use the Anthropic key and then bills the API, not the plan.
- Use `/login openai`, not the older `openai-codex` login. The older one uses the Codex limits, and Codex can automatically use credits that you already have.
- When the Claude limit is reached, wait for the reset and resume the session, or use the fallback.
- The cost figures in Pi and in Claude's JSON are estimates, not your bill. Look at the usage page of each plan.

**Optional extra:** Claude Max includes $100 and Ultra $200 of API credits a month; Pro has none ([Anthropic](https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers)). They need an API key and don't cover Claude Code, so this plan doesn't use them. We don't know the owner's plan.

### Fallback: OpenAI for every role

The launcher starts `pi --print` with `gpt-6.2-sol` instead of `claude -p`. Or use `pi-subagents`, which has background runs, resume and worktrees built in. This needs one plan login and no Claude Code. But the Claude guards then cover nothing: the full guard extension (section 3) must exist first.

## 7. CI and the Claude GitHub app

**No CI job needs an agent.** None of the 7 files in `.github/workflows/` names Claude, Anthropic or an agent. They run checks, tests and deploys.

**The Claude GitHub app does nothing visible here.** On the newest commit of 7 recent PRs (#117 to #150), only `github-actions` and `netlify` have check suites. The newest 100 issue and PR comments are from the owner's account and `github-actions[bot]`. There are no review comments in the repo. Local sessions open the PRs with the owner's account. Not confirmed: whether the app is installed. The owner can look in **Settings → GitHub Apps**. If it is there, removing it should change nothing in CI.

**Don't add an agent to CI for now.** For automation, OpenAI says "API keys are still the recommended default" ([auth](https://learn.chatgpt.com/docs/auth)), and the owner doesn't want API keys. This repo is also public, so PR text can carry instructions for the agent.

## Files that name or depend on Claude Code

| Group                | Files                                                                                                                                                                    | Change                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Settings             | `.claude/settings.json`                                                                                                                                                  | Keep for the Claude roles. Add `.pi/extensions/` and the launcher next to it                          |
| Entry points         | `CLAUDE.md`, `.claude/skills/` (symlinks)                                                                                                                                | Keep. Claude loads them; Pi ignores them                                                              |
| Hook scripts         | `scripts/agent-stop-check.sh`, `design-md-hook.sh`, `design-review-check.sh` and its test                                                                                | No change                                                                                             |
| Worktrees            | `.gitignore`, `.worktreeinclude`, `prune-worktrees.test.ts`, skills `git-workflow` and `conventional-git`                                                                | Keep the path. The launcher copies the `.worktreeinclude` files if Claude doesn't create the worktree |
| Path lists           | `scripts/sensitive-files.txt` (CODEOWNERS after #131), `ci-changed-code.sh` and its test, `check-comments.ts`, `.dockerignore`, `.prettierignore`, `stryker.config.json` | Add `.pi` and the launcher. Keep `.claude`                                                            |
| Skill words          | 8 files with "Skill tool": in `atdd`, `diagnose`, `implement-spec` (2), `retro`, `tdd`, `to-spec`, `wayfinder`                                                           | "Load the skill `x`"                                                                                  |
| Hook words           | `design-review` ("Stop hook")                                                                                                                                            | None now. It still fires in Claude                                                                    |
| `CLAUDE.md` mentions | `retro`, `setup-matt-pocock-skills`, `writing-for-agents`                                                                                                                | Low priority. Upstream skills are kept as published                                                   |
| Docs                 | `README.md`, `docs/software-factory.md`, `docs/agents/issue-tracker.md` (slash commands)                                                                                 | Name Pi as the main session, the launcher and `/skill:` commands                                      |
| No change            | `scripts/check-commit-trailers.sh` and its test, `conventional-git/evals/evals.json`                                                                                     | They guard against AI trailers. Keep them                                                             |

**Don't delete `.claude/` or `CLAUDE.md` now.** The Claude roles need them. You can delete them later, if Claude Code is dropped.

`pnpm lint` will also check TypeScript in `.pi/`. `tsconfig.json` doesn't include that folder, so the ticket must add it or lint may fail (not tested).

## Migration options

| Option                                                                     | Good                                                                                         | Bad                                                                                                                 |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **A. Main session in Pi, Claude roles through our launcher (recommended)** | Keeps our rules, hooks and auto mode for the code work. No third-party package. Easy to undo | We write and maintain the launcher. Two tools and two logins                                                        |
| **B. The same, with `pi-subagents`**                                       | Background runs and a status screen are built in                                             | Third-party code before 1.0. Its Claude writer can't run tests; an own profile still needs our script               |
| **C. OpenAI for every role (fallback)**                                    | One tool, one login. Claude Code is dropped                                                  | All guards must be rebuilt. No Claude at all, which is not what the owner prefers. All work uses the ChatGPT limits |

**Recommendation: A, in stages.** Set up the agent account and the merge block, build the container, write the launcher and the guard, then do one Bug or Ticket. Switch when that PR passes the same checks with no lost guard. Merge #131 at any time before the switch. To undo the move, start Claude Code as the main session again: its files are still there.

## Decisions for the owner

1. **Which option?** A, in stages. This moves only the main session. Claude Code is not dropped.
2. **Does #131 come first?** Not its merge. The trial needs only the agent account (steps 1 to 5) and a tested merge block (step 6.3). Merge #131 before the switch.
3. **Machine account or GitHub App?** Keep the machine account from #131. Pi works with both.
4. **Do you need a subagent package?** No. Use our own launcher. Look at `pi-subagents` again only for the fallback, or if background runs are hard to build.
5. **Is it acceptable that the main session has no auto mode check?** Yes, but only inside a container that has no owner GitHub credentials. The two plan logins are the exception (section 5).
6. **Where does Pi run?** A plain container: on the 8 GB server for one session, on the Mac for more.
7. **How do you pay for models?** Decided: only the ChatGPT and Claude plans, with paid extra use turned off. No API keys, and no Claude login in Pi.
8. **Which models?** Decided for now: Claude writes and reviews, an OpenAI model orchestrates. Proposal: `opus` for both Claude roles, `gpt-6.2-sol` for the main session.
9. **Who may allow fewer tests?** Only the owner, enforced on GitHub.
10. **Keep the Claude files?** Yes. Decide about deleting them later, if you drop Claude Code.
11. **Is a reviewer from the same vendor good enough?** Yes for now, with a fresh session each time. Add an OpenAI review for risky PRs.

## Proposed tickets (draft)

1. **Agent account and merge block.** #131 steps 1 to 5 and 6.3, then tests 1 to 3 of step 8. This is the owner's work. No dependency; #131 can stay open.
2. **Enforce `tests-reduced` on GitHub.** The workflow accepts the label only from the owner. No dependency.
3. **Agent container.** Pinned Pi and Claude Code CLI, firewall, the agent's GitHub credentials, two plan logins, no API keys. You can build it now; adding the GitHub credentials needs 1.
4. **Launcher for the Claude roles.** The script, the role files (implementer, reviewer, design reviewer, search) and the Pi tool that runs it in the background. Test: `AGENTS.md`, skills and hooks load; a deny rule blocks; denials reach the main session; resume works; a reviewer can't edit; the run uses the plan. No dependency.
5. **Guard extension for the Pi main session.** The deny rules, and no direct `claude` calls. Add `.pi` and the launcher to the sensitive paths (`CODEOWNERS` after #131) and the path lists. After 4.
6. **Words that suit both tools.** "Load the skill", and "start a fresh subagent" with the launcher. No dependency.
7. **Trial.** One Bug or Ticket from start to PR with Pi. Write down the use of each plan, the time, what failed and which calls were denied. After 1 to 6.
8. **Switch the main session.** Merge #131 first. Update `README.md` and `docs/software-factory.md`. Keep `.claude/` and `CLAUDE.md`. After 7 and the owner's yes.

**Later, only if Claude Code is dropped:** rebuild the hooks for Pi, delete `.claude/` and `CLAUDE.md`, and uninstall the Claude GitHub app if it is there.

## Not confirmed

- Anything that needs Pi to run: the guard, the background launcher, and how well an OpenAI model follows our orchestration skills.
- That "Restrict updates" stops a merge by the agent account (#131, step 8).
- Whether the Claude GitHub app is installed.
- Which plans the owner has, so also the exact limits and models.
- That Anthropic allows another agent tool to start `claude -p` on a plan. This is our reading.
- The `claude -p` flags together, with our hooks. I read the docs and didn't run them.
- How much of the Claude plan one ticket uses.
- A way to keep both plan logins away from agent commands.
- Pi's memory use, and how `sbx/pi` works with this repo's tests.
- The code of `pi-subagents` and `pi-web-access`. I read the docs and a few source files, not all of it.
