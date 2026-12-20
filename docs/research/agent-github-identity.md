# Research: a GitHub identity for agents (issue #105)

Researched 2026-12-20 against primary sources. Each claim has its source next to it. "Unconfirmed" means no primary source said it.

## Answer

Use a **GitHub App** that the owner registers under their personal account. Give it only Contents, Pull requests and Workflows write (plus the Metadata read it always needs). Agents get a 1-hour installation token from a small local helper script. Then add a `CODEOWNERS` file and turn on "require review from code owners" and at least one approval in the `main` ruleset. A machine user is the weaker choice for this repo: a fine-grained PAT can't be used on a repo where the user is only a collaborator, so it would need a classic PAT, and a personal-repo collaborator always gets full write access. Neither option can hide labels from an identity that can write pull requests, so the label trick in the `owner-approval` gate stays open. The owner's approving review replaces the gate. The biggest remaining risk is not GitHub: the owner's own `gh` token and SSH key stay on the Mac, where an agent can reach them.

## Comparison

| | GitHub App (installation token) | Machine user + fine-grained PAT | Machine user + classic PAT |
|---|---|---|---|
| Works on this personal-account repo | Yes | **No.** Fine-grained PATs can't "contribute to repositories where the user is an outside or repository collaborator" ([PAT docs](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)) | Yes |
| Cost | No seat: "a GitHub App does not consume a GitHub seat" ([deciding](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/deciding-when-to-build-a-github-app)). Pricing for app registration not stated; unconfirmed but none found | One extra free account allowed: "no more than one free machine account in addition to your free Personal Account" ([ToS B.3](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service)) | Same |
| Permission scope | Per permission, per repo; can be narrowed again per token ([install token](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app)) | n/a | `public_repo` = "read/write access to code, commit statuses, …" on all public repos the user can reach ([scopes](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps)) |
| Can set commit statuses | Only with "Commit statuses" permission, so leave it out | n/a | Yes, `public_repo`/`repo` include statuses |
| Can add labels | Yes, if it has Pull requests write | n/a | Yes (collaborators "manage labels") |
| Token lifetime | 1 hour ([install token](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app)) | 1–366 days or none | Long-lived |
| Git transport | HTTPS only, `x-access-token:<token>` ([as installation](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation)) | n/a | HTTPS or the machine user's own SSH key |
| Commit signing | Verified only for commits GitHub creates through the API as the app; local `git commit` is unsigned | n/a | SSH or GPG key on the machine account |
| Shows as | `<slug>[bot]` | n/a | A normal user |
| Setup effort | Register app, make key, install, write helper | n/a | Second account, email, 2FA, invite, PAT |

## 1. Options in detail

### Terms and cost

- Machine accounts are allowed. A human must create it, accept the Terms and give a valid email, and "the owner of the Account is ultimately responsible for the machine's actions." One free machine account is allowed in addition to the personal account. ([ToS B.3](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service))
- A personal account can register a GitHub App, and the webhook is optional ("deselect Active" for an auth-only app). ([registering](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/registering-a-github-app))
- A GitHub App does not use a seat. ([deciding](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/deciding-when-to-build-a-github-app))

### GitHub App setup and token refresh

1. Register the app under the owner's account. Turn off the webhook. Set permissions (section 2).
2. Generate a private key. Install the app on `dkelsen/fitness-app` only.
3. To get a token: sign a JWT with the private key, then `POST /app/installations/{id}/access_tokens`. The token "will expire after 1 hour". The request can narrow `repositories` and `permissions`, but never beyond what the app has. ([install token](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app))
4. For git, use the token as the HTTPS password with user `x-access-token`. ([as installation](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation))

`gh` has no command to mint installation tokens. The `gh auth` manual lists none, and `--with-token` expects a PAT ([gh auth login](https://cli.github.com/manual/gh_auth_login)). So a local session needs a helper script that mints a token and hands it to `gh` (`GH_TOKEN`) and git (a credential helper). Because the token lasts 1 hour, the helper must run again before each use or on expiry. A git credential helper is a natural fit: git calls it each time it needs a password ([gitcredentials](https://git-scm.com/docs/gitcredentials)). `gh` reads `GH_TOKEN` once per process, so a long session needs a wrapper that refreshes it. (The refresh pattern is our design, not a GitHub feature.)

In GitHub Actions, `actions/create-github-app-token` mints the token, narrows it with `permission-*` inputs, and revokes it when the job ends ([action README](https://github.com/actions/create-github-app-token)).

### Machine user setup

1. Create a second account with its own email and 2FA. Accept the ToS for it.
2. Invite it as a collaborator. On a personal repo that gives full write (section 2).
3. Make a **classic** PAT (`public_repo` is enough for this public repo), because fine-grained PATs don't work for collaborators ([PAT docs](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)). The same doc lists more fine-grained gaps, for example "contribute to public repos where the user is not a member".
4. Add an SSH key for push and an SSH signing key.

### Attribution

- API actions of an installation "are attributed to the app" ([as installation](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation)).
- For local git commits, set `user.name` to `<app-slug>[bot]` and `user.email` to `<bot-user-id>+<app-slug>[bot]@users.noreply.github.com`. The ID is the bot *user* ID from `https://api.github.com/users/<app-slug>%5Bbot%5D`, not the app ID. Source: GitHub's own [create-github-app-token README](https://github.com/actions/create-github-app-token). Unconfirmed on docs.github.com.

### Signing

- GitHub signs web-interface commits with its `web-flow` key. Bots and GitHub Apps get verified commits only when the request is authenticated as the app and sets no custom author, committer or signature, for example through the Commits API. ([signature verification](https://docs.github.com/en/authentication/managing-commit-signature-verification/about-commit-signature-verification))
- A `git commit` made locally with an app token is **unsigned**. The docs don't describe a way for an app to sign locally (unconfirmed that none exists).
- A machine user can sign locally with SSH (Git 2.34+) or GPG, like any user. ([signature verification](https://docs.github.com/en/authentication/managing-commit-signature-verification/about-commit-signature-verification))
- "Require signed commits" means "contributors and bots can only push commits that have been signed and verified". Unsigned head commits can block a squash merge. ([available rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)) The rule targets `main`, so unsigned feature-branch commits are fine if PRs are squash-merged by the owner on the web: unconfirmed, because the doc says unsigned head commits *can* block a squash merge. With an app, either skip this rule or make agents create commits through the API.

## 2. Minimum permissions

### What the agent needs and what each permission brings

| Need | App permission | Side effect |
|---|---|---|
| Push branches (git over HTTPS) | Contents: write ([choosing permissions](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/choosing-permissions-for-a-github-app)) | Also allows `PUT …/pulls/{n}/merge` ([app permissions](https://docs.github.com/en/rest/authentication/permissions-required-for-github-apps)). Rules must block merges without review. |
| Push changes to `.github/workflows/*` | Workflows: write ([choosing permissions](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/choosing-permissions-for-a-github-app)) | Agents in this repo edit workflows, so it is needed. A workflow change runs with the workflow's token, so owner review of workflow files matters. |
| Open and update PRs, request reviewers | Pull requests: write ([app permissions](https://docs.github.com/en/rest/authentication/permissions-required-for-github-apps)) | **Also allows adding and removing labels.** The label endpoints accept "Issues **or** Pull requests" write ([app permissions](https://docs.github.com/en/rest/authentication/permissions-required-for-github-apps), [PAT permissions](https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens)). |
| Comment on PRs | Pull requests: write (same "Issues or Pull requests" rule) | — |
| Comment on and edit issues | Issues: write (optional) | Labels on issues |
| Read CI results | Actions: read, Checks: read (optional) | — |

Leave out: Commit statuses, Checks write, Administration, Secrets, Environments, Repository hooks.

So: **no permission set lets an identity open PRs but not add labels.** The `owner-approved` label stays reachable. But commit statuses can be kept away: the status endpoint needs "Commit statuses: write" ([app permissions](https://docs.github.com/en/rest/authentication/permissions-required-for-github-apps)).

The current `main: checks must pass` ruleset already pins every required check, `owner-approval` included, to `integration_id: 15368` (GitHub Actions). With an app source set, "If the status is set by any other person or integration, merging won't be allowed." ([available rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)) So a status that an agent posts with its own token already doesn't count. The weak point is the label: the label triggers the workflow, and the workflow (as GitHub Actions) sets the status.

### Collaborator role on a personal repo

A personal repo has only owner and collaborators. Collaborators can push and "manage labels", and their review "affects the mergeability". For finer roles you must "create a repository within an organization". ([personal repo permissions](https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-personal-account-on-github/managing-personal-account-settings/permission-levels-for-a-personal-account-repository)) A machine user here therefore gets full write, labels included, and its classic PAT reaches statuses too ([scopes](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps)).

### Blocking pushes to `main` and bypass

- Current rulesets (read with `gh api`): `main: changes only through PRs` (no deletion, no force push, PR required, 0 approvals, code-owner review off) and `main: checks must pass` (8 required checks). Both have an **empty bypass list**.
- A PR-required rule already stops direct pushes to `main` for every actor not in the bypass list. Bypass applies only to actors you add: "users with certain roles, specific teams, or GitHub Apps" ([available rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets), [about rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)). Keep the app out of the list.
- The docs don't say outright that an admin can't bypass when the list is empty (unconfirmed, though it matches how the list is described).
- Without Administration permission, the app can't edit rulesets. Only the owner can.

## 3. Reviews and approvals

- "Pull request authors cannot approve their own pull requests." ([approving](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/approving-a-pull-request-with-required-reviews)) Once the app or machine user is the author, the owner can approve. That fixes the main problem in the issue.
- Approvals count only from people with write or admin access ([approving](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/approving-a-pull-request-with-required-reviews)). The owner is admin.
- The app can't approve its own PRs (it is the author). Whether an app's approving review on *another* author's PR counts toward required approvals is unconfirmed. The docs only say Copilot reviews don't count. A machine user with write access could approve PRs it didn't open, for example the owner's.
- Code owners "must have write permissions". The CODEOWNERS file goes in `.github/`, root or `docs/`, and the copy on the **base branch** is used. Protect it by making the owner the code owner of the file itself. ([code owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners)) An agent's PR that edits CODEOWNERS therefore can't remove the owner's review for that same PR.
- With "require review from code owners", a PR touching owned files "must be approved by that code owner". "Dismiss stale approvals" removes approval when the diff changes. "Require approval of the most recent reviewable push" requires approval "from someone other than the last person to push". ([available rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets))
- Admin bypass: the owner is admin, but with an empty bypass list the owner must still approve or edit the ruleset. That is a deliberate human act, so it doesn't undermine the gate. What would undermine it is an agent using the owner's token (section 4).

**Which is better at replacing the label gate:** the code-owner review. Only the owner's own account can create it, while any PR writer can add a label.

**Merges:** Contents write lets the app merge a PR ([app permissions](https://docs.github.com/en/rest/authentication/permissions-required-for-github-apps)). With 0 required approvals, an agent can merge any PR that touches no owned file. To make the rules stop that, set required approvals to 1. Then the owner approves every PR. That matches "the human reviews the work in the PR" in `AGENTS.md`.

## 4. Getting the token into local sessions

| Mechanism | What it does | Source |
|---|---|---|
| `GH_TOKEN` env var | Used for github.com and "takes precedence over previously stored credentials" | [gh environment](https://cli.github.com/manual/gh_help_environment) |
| `GH_CONFIG_DIR` | Separate `gh` config dir, so a separate stored login | [gh environment](https://cli.github.com/manual/gh_help_environment) |
| `gh auth login` / `gh auth switch` | One active account per host; switching is per host, not per directory (scope not stated: unconfirmed). It would also switch the owner's own terminal. | [gh auth switch](https://cli.github.com/manual/gh_auth_switch) |
| git credential helper with a URL context | `[credential "https://github.com/dkelsen/fitness-app"]` plus `useHttpPath`; an empty `helper =` resets inherited helpers such as `osxkeychain`; a `!` helper runs a shell snippet | [gitcredentials](https://git-scm.com/docs/gitcredentials) |
| `includeIf "gitdir:…"` | Loads a config file (agent `user.name`, `user.email`, credential helper) only for repos under a path | [git-config](https://git-scm.com/docs/git-config) |
| Claude Code `env` in `.claude/settings.local.json` | Per-project env for sessions. Claude Code adds `**/.claude/settings.local.json` to the *global* git excludes when it writes the file. Here it is ignored through `~/.config/git/ignore`, not the repo `.gitignore`. | [Claude Code settings](https://code.claude.com/docs/en/settings) |

Suggested shape (design, not tested):

1. Keep the app private key in the macOS Keychain or a file outside the repo, for example `~/.config/fitness-agent/`.
2. A helper script `fitness-agent-token` mints a 1-hour token.
3. Agent git identity: an `includeIf` file sets `user.name`/`user.email` to the bot identity, switches the remote to HTTPS, resets `credential.helper` and calls the helper. The remote is SSH today (`git@github.com:…`), and SSH uses the owner's key.
4. For `gh`: a wrapper that sets `GH_TOKEN` from the helper on each call, or `env.GH_TOKEN` in `settings.local.json` refreshed by a hook. A static value expires after 1 hour.

Note: with `includeIf`, the owner's own commits in this checkout also get the bot identity. Use a separate checkout or worktree path for agents, or set the identity only through env vars in agent sessions (`GIT_AUTHOR_NAME`, `GIT_COMMITTER_EMAIL` and so on).

### The owner's token stays reachable

Today `gh auth status` shows `dkelsen` logged in through the keyring with scopes `repo`, `admin:public_key`, `read:org`, `gist`. git uses `osxkeychain` for HTTPS, and the remote uses the owner's SSH key. An agent that can run shell commands can run `gh auth token` or use those keys, whatever `GH_TOKEN` says.

- Claude Code's sandbox hides `~/.ssh` (private keys) by default. But "Credentials for npm, the GitHub CLI, Git over HTTPS … stay readable", and "the macOS Keychain" is not covered. ([sandbox reference](https://code.claude.com/docs/en/sandbox-reference)) Also, "Bash sandboxing isn't a security boundary." ([sandboxing](https://code.claude.com/docs/en/sandboxing))
- `sandbox.credentials` can deny more files and env vars ([sandbox setup](https://code.claude.com/docs/en/sandbox-setup)). It doesn't cover the Keychain.
- Strong options, strongest first:
  1. Run agents as a separate macOS user, or in a container or VM. Claude Code points to this for real limits ([sandboxing](https://code.claude.com/docs/en/sandboxing)).
  2. Log the owner's `gh` out on this Mac. Do owner actions (approve, merge, settings) in the browser. Use an SSH key with a passphrase, or a hardware key, for the owner's own pushes.
  3. At minimum, give the owner's PAT less scope and add Claude Code deny rules (`Bash(gh auth token*)` and similar). This is a string match only, as the issue says.

### GitHub Actions

Claude Code's Action authenticates as the official Claude GitHub App by default. That app's permission set is broad (Workflows write, Checks write, Repository hooks write, Actions write and more) and can't be reduced at install. Anthropic suggests a custom app with Contents, Issues and Pull requests for least privilege. ([Claude Code GitHub Actions](https://code.claude.com/docs/en/github-actions)) The same custom app can serve local and Actions sessions, through `actions/create-github-app-token` with `github_token:`.

## 5. Changes in the repo

1. **`.github/CODEOWNERS`**: owner `@dkelsen` for each path in `scripts/sensitive-files.txt`, plus `.github/CODEOWNERS` itself. CODEOWNERS uses gitignore-style patterns, so convert globs such as `*/AGENTS.md` to `**/AGENTS.md` (syntax per [code owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners)).
2. **Ruleset `main: changes only through PRs`**: `require_code_owner_review: true`, `required_approving_review_count: 1` (decision below), `dismiss_stale_reviews_on_push: true` or `require_last_push_approval: true`. Keep the bypass list empty.
3. **Ruleset `main: checks must pass`**: drop `owner-approval` from the required checks once the code-owner review is live.
4. **Remove the gate**: `.github/workflows/owner-approval.yml`, `scripts/check-sensitive-files.sh`, the label, and the label and status deny rules in `.claude/settings.json`. Either keep `scripts/sensitive-files.txt` as the source for CODEOWNERS, or delete it. If the gate stays for a while, make it check `github.event.sender.login` (the user who triggered the event, per [webhook payloads](https://docs.github.com/en/webhooks/webhook-events-and-payloads)) so only the owner's label counts.
5. **Docs**: describe the agent identity and token helper in `docs/agents/`; perhaps an ADR (see `docs/adr/README.md`).
6. **Git identity**: agent sessions push over HTTPS with the app token. Check the "No AI trailers in commits" check against the bot author.

## Open decisions for the owner

1. GitHub App (recommended) or machine user with a classic PAT and SSH signing.
2. Require 1 approval on **every** PR, or only on PRs that touch owned files. With 0, the app can merge other PRs itself, because Contents write allows merges.
3. Signed commits on `main`: skip, or make agents commit through the API so GitHub signs as the app.
4. How to keep the owner's credentials away from agents: separate macOS user or container, owner `gh` logout, or deny rules only.
5. Remove the `owner-approval` gate at once, or keep it, with a sender check, until the code-owner review is proven.
6. Whether agents in GitHub Actions use the official Claude app or the same custom app.

## Unconfirmed

- The bot noreply email format is only in GitHub's `create-github-app-token` README, not on docs.github.com.
- Whether an admin is blocked when a ruleset's bypass list is empty: implied, not stated.
- Whether "require review from code owners" works with 0 required approvals.
- Whether an app's approving review on someone else's PR counts toward required approvals.
- Whether unsigned feature-branch commits block a squash merge into a `main` that requires signed commits ("can block").
- Whether `gh auth git-credential` honours `GH_TOKEN`.
- Whether apps cost anything to register (no cost found).

## Sources

- GitHub Terms of Service, B.3: https://docs.github.com/en/site-policy/github-terms/github-terms-of-service
- Permission levels for a personal account repository: https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-personal-account-on-github/managing-personal-account-settings/permission-levels-for-a-personal-account-repository
- Generating an installation access token: https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app
- Authenticating as an installation: https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation
- Deciding when to build a GitHub App: https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/deciding-when-to-build-a-github-app
- Registering a GitHub App: https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/registering-a-github-app
- Choosing permissions for a GitHub App: https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/choosing-permissions-for-a-github-app
- Permissions required for GitHub Apps: https://docs.github.com/en/rest/authentication/permissions-required-for-github-apps
- Permissions required for fine-grained PATs: https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens
- Managing personal access tokens: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- Scopes for OAuth apps (classic PAT scopes): https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps
- About commit signature verification: https://docs.github.com/en/authentication/managing-commit-signature-verification/about-commit-signature-verification
- Available rules for rulesets: https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets
- About rulesets: https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets
- About code owners: https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners
- Approving a PR with required reviews: https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/approving-a-pull-request-with-required-reviews
- Webhook events and payloads: https://docs.github.com/en/webhooks/webhook-events-and-payloads
- actions/create-github-app-token README: https://github.com/actions/create-github-app-token
- gh environment: https://cli.github.com/manual/gh_help_environment
- gh auth login: https://cli.github.com/manual/gh_auth_login
- gh auth switch: https://cli.github.com/manual/gh_auth_switch
- gh auth setup-git: https://cli.github.com/manual/gh_auth_setup-git
- git-config (includeIf): https://git-scm.com/docs/git-config
- gitcredentials: https://git-scm.com/docs/gitcredentials
- Claude Code settings: https://code.claude.com/docs/en/settings
- Claude Code sandboxing: https://code.claude.com/docs/en/sandboxing
- Claude Code sandbox setup: https://code.claude.com/docs/en/sandbox-setup
- Claude Code sandbox reference: https://code.claude.com/docs/en/sandbox-reference
- Claude Code GitHub Actions: https://code.claude.com/docs/en/github-actions
