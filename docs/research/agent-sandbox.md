# Research: where agents run, and on what hardware (issue #105)

Researched 2026-12-20 against primary sources. Each claim has its source next to it. "Unconfirmed" means no primary source said it. This note follows on from "The owner's token stays reachable" in [agent-github-identity.md](agent-github-identity.md).

## Answer

Run the agents in a **plain container** (rootless Docker or Podman) that holds only the agent's own credentials: the GitHub App token and the model API key. Base it on Anthropic's reference dev container and its default-deny firewall. Reach it over SSH plus tmux, or later through T3 Code.

- **Where:** the owner's 8 GB Ubuntu server can run **one** agent session with this repo's full test suite, if tests run with 2 workers. It can't run two sessions that test at the same time. For 2 or more sessions, run the container on the Mac (it has 36 GB) or rent a 16 GB VM.
- **Why a plain container:** it keeps the owner's Keychain, `gh` token and SSH key out, because none of them exist inside it. It works the same for Claude Code and Pi. It needs no account and no hardware virtualisation (KVM, the Linux kernel feature for VMs).
- **Stronger option:** Docker Sandboxes (`sbx`). Each sandbox is a microVM (a small virtual machine), outbound traffic is denied by default, and a proxy outside the VM adds API keys to requests, so the agent never sees them. On Linux it needs Ubuntu 24.04+ and KVM. Pi is not a built-in agent there.
- **Not enough alone:** a separate macOS user. It hides the owner's Keychain and home folder, but has no network control.

## Comparison

| Option                                  | Credentials and files                                                                                                                                                                                                                                                                                                                                                                                                                                     | Network egress                                                                                                                                                                                                                                                                                                                                                   | Setup effort                                                                                  | Cost                                                                                                                                                                                                                           | How the owner reaches it                                                                                                   |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| **Claude Code reference dev container** | Only what you mount. Docs warn not to mount `~/.ssh` and say a malicious project can still exfiltrate "anything accessible inside the container, including the Claude Code credentials" ([devcontainer](https://code.claude.com/docs/en/devcontainer))                                                                                                                                                                                                    | `init-firewall.sh` sets iptables `OUTPUT DROP` and allows npm, `api.anthropic.com`, a few telemetry hosts and **all GitHub IP ranges** from `api.github.com/meta` ([script](https://github.com/anthropics/claude-code/blob/main/.devcontainer/init-firewall.sh)). Needs `NET_ADMIN` and `NET_RAW` ([devcontainer](https://code.claude.com/docs/en/devcontainer)) | Medium ([sandbox environments](https://code.claude.com/docs/en/sandbox-environments))         | Free. Docker Desktop is free for personal use ([license](https://docs.docker.com/subscription/desktop-license/))                                                                                                               | VS Code or another Dev Containers editor; or `docker exec` / SSH plus tmux                                                 |
| **Docker Sandboxes (`sbx`)**            | "Each sandbox runs in a lightweight virtual machine (microVM) with its own filesystem" ([overview](https://docs.docker.com/ai/sandboxes/)). Workspace can be mounted, or the host repo mounted read-only with a private clone ([security](https://docs.docker.com/ai/sandboxes/security/)). "A proxy outside the sandbox adds the key to requests"; "The token stays in the secret store" ([credentials](https://docs.docker.com/sandboxes/credentials/)) | "Sandboxes deny outbound connections unless a rule allows them." Presets: Locked Down, Balanced, Open ([network](https://docs.docker.com/sandboxes/network-access/))                                                                                                                                                                                             | Low for built-in agents                                                                       | Local: no paid plan stated (unconfirmed). Cloud: pay per size and runtime ([get started](https://docs.docker.com/sandboxes/get-started/))                                                                                      | `sbx` CLI, web console; T3 Code integration exists ([T3 Code](https://docs.docker.com/ai/sandboxes/integrations/t3-code/)) |
| **Plain Docker or Podman container**    | Only what you mount and pass in. Rootless mode runs daemon and containers in a user namespace ([Docker rootless](https://docs.docker.com/engine/security/rootless/)); rootless Podman "gains no privileges when it runs" ([Podman rootless](https://github.com/containers/podman/blob/main/docs/tutorials/rootless_tutorial.md))                                                                                                                          | Your choice: `--network none`, or a firewall like the reference script. Limits with `--memory`, `--cpus`, `--cap-drop` ([podman run](https://docs.podman.io/en/latest/markdown/podman-run.1.html))                                                                                                                                                               | Medium to high ([sandbox environments](https://code.claude.com/docs/en/sandbox-environments)) | Free                                                                                                                                                                                                                           | SSH to the host, then `tmux` inside the container                                                                          |
| **Separate macOS user**                 | Own home folder and login Keychain, so the owner's `gh` token and SSH key are out of reach (separation is how macOS user accounts work; Apple doesn't state it as a security boundary for this use, unconfirmed). Standard users "can't add users or change other users' settings" ([Apple](https://support.apple.com/guide/mac-help/add-a-user-or-group-mchl3e281fc9/mac))                                                                               | None built in                                                                                                                                                                                                                                                                                                                                                    | Low                                                                                           | Free                                                                                                                                                                                                                           | `ssh agent@localhost` plus tmux, or Fast User Switching                                                                    |
| **MicroVM or full VM**                  | "The strongest separation, with its own kernel" ([sandbox environments](https://code.claude.com/docs/en/sandbox-environments))                                                                                                                                                                                                                                                                                                                            | Your own firewall in the VM or on the host                                                                                                                                                                                                                                                                                                                       | High                                                                                          | Free on own hardware; cloud VM cost varies                                                                                                                                                                                     | SSH plus tmux                                                                                                              |
| **Amp Orbs**                            | "Cloud sandboxes where Amp agents work without using your computer" ([orbs](https://ampcode.com/docs/orbs)). Secrets are written to `~/.env` and "the agent … can read every value in it" ([secrets](https://ampcode.com/docs/orbs/handling-secrets)). By default orbs push and open PRs "as the person who started the thread"; a project can use the Amp GitHub App bot instead ([GitHub](https://ampcode.com/docs/integrations/github))                | Not documented on the pages read (unconfirmed)                                                                                                                                                                                                                                                                                                                   | None                                                                                          | $0.08/h (1 CPU, 2 GB) to $1.32/h (16 CPU, 32 GB) ([sizes](https://ampcode.com/docs/orbs/sizes-and-costs)). Self-hosted orbs are free on Hobby, Individual and Teams ([self-hosted](https://ampcode.com/docs/orbs/self-hosted)) | Web, iPhone app, `amp -ox` CLI ([orbs](https://ampcode.com/docs/orbs))                                                     |
| **T3 Code**                             | **Not an isolation layer.** It is a control app: "Drive T3 Code from your phone, browser … while your agents run on a host computer or server" ([remote access](https://github.com/pingdotgg/t3code/blob/main/docs/user/remote-access.md)). Isolation comes from where the host runs                                                                                                                                                                      | None of its own                                                                                                                                                                                                                                                                                                                                                  | Low on top of a host                                                                          | Free tier links up to 3 hosts ([remote access](https://github.com/pingdotgg/t3code/blob/main/docs/user/remote-access.md))                                                                                                      | Desktop, browser (`app.t3.codes`), phone; over LAN, Tailscale, SSH or T3 Connect relay                                     |

Notes on the table:

- **Amp Orbs run the Amp agent.** The pages read don't say they run Claude Code or Pi (unconfirmed). They also act as the owner by default, which is the problem #105 tries to fix.
- **The reference firewall allows all of GitHub.** An agent inside it can still push to any repo its token reaches. With a GitHub App token scoped to this one repo, that is acceptable.
- **Claude Code's own Bash sandbox doesn't cover the Keychain** and "isn't a security boundary" (see [agent-github-identity.md](agent-github-identity.md)). Run `--dangerously-skip-permissions` sessions "inside a container, a VM, or the sandbox runtime" ([sandbox environments](https://code.claude.com/docs/en/sandbox-environments)).

### Fit with Pi (issue #116)

| Option                                    | Pi compared with Claude Code                                                                                                                                                                                                                                   |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Any container or VM                       | **Better fit, and more needed.** Pi "intentionally does not have a sandbox" and tells users to "contain it within a container, virtual machine or other Sandbox solution" ([Pi SECURITY.md](https://github.com/earendil-works/pi/blob/main/SECURITY.md))       |
| Reference dev container                   | Works, but the image installs Claude Code and allows only Anthropic hosts. Add Pi and your model provider's host                                                                                                                                               |
| Claude Code Bash sandbox, sandbox runtime | Claude Code features. They don't apply to Pi. (`srt` can wrap any process ([sandbox environments](https://code.claude.com/docs/en/sandbox-environments)), so it may wrap Pi; unconfirmed)                                                                      |
| Docker Sandboxes                          | **Worse.** Pi is not in the built-in agent list (Claude Code, Codex, Copilot, Cursor, Droid, Gemini, Kiro, OpenCode, Docker Agent, Shell) ([agents](https://docs.docker.com/ai/sandboxes/agents/)). Use the Shell agent or a custom kit (unconfirmed how well) |
| Amp Orbs                                  | Not usable for Pi (unconfirmed)                                                                                                                                                                                                                                |
| T3 Code                                   | **Supports Pi** (0.84.3+, Node 22.19+) and says "permissions govern Pi tool calls—not an OS sandbox" ([T3 Pi provider](https://github.com/pingdotgg/t3code/blob/main/docs/user/providers-pi.md))                                                               |

## Hardware

### What this repo runs

- `pnpm test` runs unit tests, migration tests, then end-to-end tests ([package.json](../../package.json)).
- Unit tests (Vitest) have three projects: `server`, `features`, and `component`, which runs in headless Chromium ([vite.config.ts](../../vite.config.ts)).
- End-to-end tests (Playwright) build the app, start it with PGlite (Postgres in WebAssembly) and a fake Google server, and run in Chromium and Firefox ([playwright.config.ts](../../playwright.config.ts)).
- Mutation testing (Stryker) runs with `concurrency: 3` ([stryker.config.json](../../stryker.config.json)). Not measured.
- Node 24 is required ([package.json](../../package.json)).

### Measurements

Measured on the owner's Mac (Apple M3 Pro, 11 cores, 36 GB), in an idle worktree, with `/usr/bin/time -l` and a 1-second sample of the summed RSS (resident memory) of the whole process tree. Other agent sessions loaded the Mac (load average 24 to 44), so times are slow, not typical. Summed RSS counts shared pages more than once, so the memory figures are upper bounds.

| Run                                  | Wall time | Peak memory (process tree) | Largest single process | Result                                |
| ------------------------------------ | --------- | -------------------------- | ---------------------- | ------------------------------------- |
| `vitest --run`, default workers      | 89 s      | 7.0 GB                     | 1.8 GB                 | 762 passed, 1 timed out at 5 s (load) |
| `vitest --run --maxWorkers=2`        | 200 s     | 3.9 GB                     | 2.0 GB                 | 763 passed                            |
| `playwright test`, default 5 workers | 153 s     | 8.4 GB                     | 0.9 GB                 | 258 passed                            |
| `playwright test --workers=2`        | 301 s     | 4.0 GB                     | 0.9 GB                 | 258 passed                            |
| Claude Code process (idle to active) | —         | 0.25 to 0.3 GB each        | —                      | 3 running sessions sampled            |

Disk on this Mac: `node_modules` 380 to 410 MB per worktree, `.git` 33 MB, Playwright's Chromium, headless shell and Firefox about 0.9 GB (shared by all sessions), build output under 30 MB.

**Main finding:** memory scales with test workers, not with the agent. One session with 2 test workers peaks at about 4 GB plus 0.3 GB for the agent.

### Can the 8 GB server run agents?

**Yes, one session. Not two that test at the same time.**

| Load                                                    | Memory need                       | Fits in 8 GB?                       |
| ------------------------------------------------------- | --------------------------------- | ----------------------------------- |
| OS, Docker, SSH                                         | about 1 GB (unconfirmed, typical) | —                                   |
| 1 session, tests with 2 workers                         | about 4.3 GB                      | **Yes**, with about 2.5 GB spare    |
| 2 sessions, tests at the same time                      | about 8.6 GB                      | **No.** Swap or out-of-memory kills |
| 2 sessions, tests take turns (a lock), or 1 worker each | about 5 to 6 GB (estimate)        | Tight but possible; slower          |
| Mutation testing (`concurrency: 3`)                     | not measured; likely 4 to 6 GB    | One at a time only                  |

What is short: RAM for parallel test runs. CPU count also matters: the 2-worker runs took 2 to 3 times as long as the default runs. The server's CPU count is not known.

Cheapest options that work, in order:

1. **One session on the server.** Cap test workers at 2 (`--maxWorkers=2`, `--workers=2`) and set a container memory limit of about 6 GB. Cost: none.
2. **Container on the Mac.** Docker Desktop gives its VM "50% of your host's memory" by default ([settings](https://docs.docker.com/desktop/settings-and-maintenance/settings/)), so 18 GB here: enough for 3 sessions. Cost: none, but the Mac must stay on.
3. **A small cloud VM, 4 vCPU and 8 GB for 1 session, or 8 vCPU and 16 GB for 3.** As a price reference, Amp's orbs of those sizes cost $0.33/h and $0.66/h ([sizes](https://ampcode.com/docs/orbs/sizes-and-costs)). Prices of other providers not checked.

### Sizing table

Per session: **2 vCPU, 4.5 GB RAM, 5 GB disk** (worktree, `node_modules`, build, logs). Shared: 1 GB RAM for the OS, about 10 GB disk for the image, Playwright browsers, Node and the pnpm store (estimate).

| Parallel sessions | vCPU     | RAM                     | Disk  | Base cost                                                    |
| ----------------- | -------- | ----------------------- | ----- | ------------------------------------------------------------ |
| 1                 | 2 to 4   | 6 GB (8 GB comfortable) | 20 GB | Own server: none. Cloud reference: $0.33/h (4 CPU, 8 GB)     |
| 3                 | 6 to 8   | 16 GB                   | 30 GB | Mac container: none. Cloud reference: $0.66/h (8 CPU, 16 GB) |
| 6                 | 12 to 16 | 32 GB                   | 50 GB | Cloud reference: $1.32/h (16 CPU, 32 GB)                     |

Cloud reference prices are Amp orb sizes, each with 60 GB disk ([sizes](https://ampcode.com/docs/orbs/sizes-and-costs)). Sessions rarely run tests at the same moment, so a lock that lets one session test at a time cuts the RAM need. That is a design idea, not measured.

No GPU is needed: models run through remote APIs, and nothing in the test suite uses one.

### OS, architecture and network

- **Architecture:** arm64 and x86_64 both work. Playwright supports "Debian 12 / 13, Ubuntu 22.04 / 24.04 / 26.04" on "x86-64 or arm64" ([Playwright](https://playwright.dev/docs/intro)). Docker Sandboxes supports Linux on "64-bit Intel or AMD processor, or 64-bit Arm processor" ([install](https://docs.docker.com/sandboxes-cli/install/)).
- **Docker Sandboxes on Linux:** "Ubuntu 24.04 or later", KVM on, user in the `kvm` group. Inside a VM it needs nested virtualisation ([install](https://docs.docker.com/sandboxes-cli/install/)).
- **Plain container on Linux:** any Ubuntu that Playwright supports. Install browsers with their system libraries in the image.
- **T3 Code over SSH:** runs on "the Linux or Apple Silicon macOS host" ([remote access](https://github.com/pingdotgg/t3code/blob/main/docs/user/remote-access.md)).
- **Network:** outbound HTTPS only. Claude Code needs `api.anthropic.com`, `claude.ai`, `platform.claude.com` and, for npm installs, `registry.npmjs.org` ([network config](https://code.claude.com/docs/en/network-config)). The repo needs GitHub and the npm registry. Tests need no internet: they use the fake Google server ([verify.md](../agents/verify.md)). No inbound port is needed if the owner connects over Tailscale or SSH. Bandwidth is small: model traffic is text (unconfirmed, not measured).

## Recommended setup for the owner's server

1. Check the server: `lsb_release -a`, `nproc`, `uname -m`, and `lsmod | grep kvm`. If it is Ubuntu 24.04+ with KVM, Docker Sandboxes is an option; otherwise use step 2.
2. Install rootless Docker or Podman. Make a non-root user `agent` that owns nothing of the owner's.
3. Build an image from the [reference dev container](https://github.com/anthropics/claude-code/tree/main/.devcontainer): Node 24, pnpm, Playwright Chromium and Firefox with system libraries, `gh`, `tmux`, and Claude Code (later Pi).
4. Adapt `init-firewall.sh`: keep the default drop; allow the model API host, `registry.npmjs.org` and GitHub. Remove VS Code hosts if not used.
5. Pass in only the agent's credentials: the GitHub App key or a token helper (see [agent-github-identity.md](agent-github-identity.md), section 4), and the model API key. Don't mount `~/.ssh`, `~/.config/gh` or any owner file.
6. Clone the repo inside the container over HTTPS with the app token. Don't bind-mount a folder that the owner also uses.
7. Start the container with limits, for example:

   ```bash
   podman run -d --name agent1 --memory 6g --cpus 3 \
     --cap-add NET_ADMIN --cap-add NET_RAW \
     -v agent1-home:/home/agent fitally-agent sleep infinity
   ```

8. Set test workers to 2 for agent sessions, for example `VITEST_MAX_WORKERS=2` or the CLI flags (env var name unconfirmed for this Vitest version).
9. Reach it: `ssh server`, then `podman exec -it agent1 tmux new -As main`. Run the agent in a tmux window. Detach with `Ctrl-b d`.
10. Later, for phone control, install T3 Code on the host and pair over Tailscale ([remote access](https://github.com/pingdotgg/t3code/blob/main/docs/user/remote-access.md)).
11. Run one session on this server. Move to the Mac or a 16 GB VM when you want parallel sessions.

## Open decisions for the owner

1. **Where:** one session on the 8 GB server, containers on the Mac, or a rented 16 GB VM?
2. **Plain container or Docker Sandboxes?** Sandboxes hide the API keys from the agent, but need Ubuntu 24.04+, KVM, a Docker sign-in, and don't list Pi.
3. **Firewall scope:** allow all of GitHub (simple), or only `github.com` and `api.github.com` through a proxy (stricter, more work)?
4. **Steering:** SSH plus tmux only, or add T3 Code for phone and browser control?
5. **Mutation testing:** run it in the agent container (one at a time) or only in the weekly CI run?

## Unconfirmed

- Whether a local Docker Sandboxes setup needs a paid plan.
- Whether Docker Sandboxes can inject a GitHub token for `git` over HTTPS with a custom secret.
- How well Pi runs in Docker Sandboxes through the Shell agent or a kit.
- Whether Amp Orbs can run Claude Code or Pi, and what egress control they have.
- Whether the `srt` sandbox runtime works well with Pi.
- The OS memory use (about 1 GB) and the shared disk total (about 10 GB) are estimates.
- Memory for mutation testing; not measured.
- The Vitest env var for the worker count.
- A separate macOS user as a security boundary: Apple's pages read here don't say so.

## Sources

- Claude Code: [devcontainer](https://code.claude.com/docs/en/devcontainer), [sandbox environments](https://code.claude.com/docs/en/sandbox-environments), [network config](https://code.claude.com/docs/en/network-config), reference [init-firewall.sh](https://github.com/anthropics/claude-code/blob/main/.devcontainer/init-firewall.sh) and [devcontainer.json](https://github.com/anthropics/claude-code/blob/main/.devcontainer/devcontainer.json)
- Docker: [Sandboxes overview](https://docs.docker.com/ai/sandboxes/), [security](https://docs.docker.com/ai/sandboxes/security/), [credentials](https://docs.docker.com/sandboxes/credentials/), [network access](https://docs.docker.com/sandboxes/network-access/), [get started](https://docs.docker.com/sandboxes/get-started/), [install](https://docs.docker.com/sandboxes-cli/install/), [agents](https://docs.docker.com/ai/sandboxes/agents/), [T3 Code integration](https://docs.docker.com/ai/sandboxes/integrations/t3-code/), [rootless](https://docs.docker.com/engine/security/rootless/), [Desktop settings](https://docs.docker.com/desktop/settings-and-maintenance/settings/), [Desktop license](https://docs.docker.com/subscription/desktop-license/)
- Podman: [podman run](https://docs.podman.io/en/latest/markdown/podman-run.1.html), [rootless tutorial](https://github.com/containers/podman/blob/main/docs/tutorials/rootless_tutorial.md)
- Apple: [Add a user or group on Mac](https://support.apple.com/guide/mac-help/add-a-user-or-group-mchl3e281fc9/mac)
- Amp: [orbs](https://ampcode.com/docs/orbs), [handling secrets](https://ampcode.com/docs/orbs/handling-secrets), [sizes and costs](https://ampcode.com/docs/orbs/sizes-and-costs), [self-hosted](https://ampcode.com/docs/orbs/self-hosted), [GitHub](https://ampcode.com/docs/integrations/github)
- T3 Code: [remote access](https://github.com/pingdotgg/t3code/blob/main/docs/user/remote-access.md), [Pi provider](https://github.com/pingdotgg/t3code/blob/main/docs/user/providers-pi.md)
- Pi: [SECURITY.md](https://github.com/earendil-works/pi/blob/main/SECURITY.md)
- Playwright: [system requirements](https://playwright.dev/docs/intro)
- This repo: `package.json`, `vite.config.ts`, `playwright.config.ts`, `stryker.config.json`, measurements above
