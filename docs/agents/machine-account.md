# Machine account for agents

Agents act on GitHub as a **machine account**: a second GitHub user that you create and invite to this repo. It has write access, its own token and its own SSH key. So GitHub tells an agent's actions apart from yours:

- You can approve an agent's PR. A PR author can't approve their own PR.
- A PR that changes a sensitive file (a path in `.github/CODEOWNERS`) merges only after your approving review.
- Only you merge. A ruleset blocks merges by the machine account.

You do every step below. Agents never create tokens, keys or accounts, and never change rulesets. The reasons for this setup are in the research note on branch `docs/105-agent-github-identity` (`docs/research/agent-github-identity.md`).

In the commands, `BOT` is the login of the machine account:

```sh
BOT=<machine-account-login>
```

## Order

The first time, do the steps in this order, so that `main` always has a gate:

1. Do "Create the account" to "Set up the agent environment", at any time.
2. Run 6.1 and 6.3 in "Change the rulesets". Code-owner review has no effect until CODEOWNERS is on `main`.
3. Merge the PR that adds this guide. The old label gate still runs from `main`, so add the `owner-approved` label one last time. The PR deletes the test of the old gate, so it also needs the `tests-reduced` label.
4. Run 6.2 straight away. Until it runs, every PR stays blocked, because the required check `owner-approval` never reports.
5. Delete the old label: `gh label delete owner-approved --repo dkelsen/fitness-app --yes`.
6. Do "Test as the machine account".

## 1. Create the account

1. Sign out of GitHub, or use a private browser window.
2. Sign up for a new account with its own email address, for example a `+agent` alias of your own address. GitHub needs a valid email.
3. Turn on two-factor authentication (2FA) for the account.

GitHub allows this. The [GitHub Terms of Service, section B.3 "Account Requirements"](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service) say:

- "You may maintain no more than one free machine account in addition to your free Personal Account."
- A human must create the machine account and accept the Terms for it. Accounts "registered by bots or other automated methods" are not allowed.
- "the owner of the Account is ultimately responsible for the machine's actions."

## 2. Invite it as a collaborator

1. As yourself: repo **Settings → Collaborators → Add people**, and add `BOT`.
2. As the machine account: open the invite email or <https://github.com/dkelsen/fitness-app/invitations>, and accept.

On a personal repo, every collaborator gets write access: push, labels, reviews. A finer role needs an organization. The rulesets in "Change the rulesets" limit what write access can do on `main`.

Don't add the machine account to any other repo or organization. Its token reaches every repo the account can reach.

## 3. Create a token

As the machine account: **Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token (classic)**.

- Note: `fitness-app agent`
- Expiration: 90 days
- Scopes: `repo` and `workflow`

`repo` lets the agent push branches and open PRs. `workflow` lets it push changes to `.github/workflows/`.

Use a classic token, not a fine-grained one. A fine-grained token reaches only repos that its user or that user's organization owns. This repo belongs to your personal account, so a fine-grained token of the machine account can't reach it ([personal access tokens](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)).

**Risk of the `workflow` scope.** The machine account can push a changed workflow to a feature branch. GitHub runs it on the PR from that branch, with the repo's secrets, before you review it. CODEOWNERS only gates the merge, not the run. The setting "Require approval for all external contributors" doesn't help: it covers PRs from forks, and the machine account is a collaborator that pushes branches in this repo ([approving workflow runs from forks](https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-workflow-runs/approving-workflow-runs-from-public-forks)). Today the Dokploy secrets are repository secrets, so such a workflow can read them. To limit this, move each secret into an environment with a protection rule ([environments](https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-deployments/managing-environments-for-deployment)). A job can read environment secrets only after the rules pass:

- Production secrets: an environment whose deployment branches are only `main`.
- Staging secrets: the `staging` environment with you as a required reviewer.

That this blocks a workflow that the machine account wrote is unconfirmed. GitHub's docs say a job gets environment secrets only after its protection rules pass, but they don't test this case. That is a separate change; it needs its own issue.

Copy the token once into the agent environment ("Set up the agent environment"). Don't save it anywhere else.

## 4. Make an SSH key

Where the agent runs, make a key with no passphrase, so the agent can use it without you:

```sh
ssh-keygen -t ed25519 -C "$BOT" -f ~/.ssh/fitally-agent -N ""
```

As the machine account, add `~/.ssh/fitally-agent.pub` **twice**: **Settings → SSH and GPG keys → New SSH key**.

1. Key type **Authentication Key**. Git uses it to push.
2. Key type **Signing Key**. GitHub uses it to show the agent's commits as Verified.

## 5. Set up the agent environment

The agent environment is where agents run: later a container (separate issue), until then a separate user account on the computer. The token and the key go **only** there:

- Never in the repo, and never in a file that git tracks.
- Never in your own login, shell profile or keychain.
- Your own `gh` login and SSH keys must not be reachable from the agent environment. If they are, an agent can still act as you.

In the agent environment, in the repo clone:

```sh
BOT_ID=$(gh api "users/$BOT" --jq .id)
git config user.name "$BOT"
git config user.email "$BOT_ID+$BOT@users.noreply.github.com"
git config gpg.format ssh
git config user.signingkey ~/.ssh/fitally-agent.pub
git config commit.gpgsign true
git config core.sshCommand "ssh -i ~/.ssh/fitally-agent -o IdentitiesOnly=yes"
git remote set-url origin git@github.com:dkelsen/fitness-app.git
```

Then log `gh` in as the machine account. Do one of these:

- `gh auth login --with-token`, and paste the token. `gh` keeps it in its own config.
- Set `GH_TOKEN` to the token in the agent environment only. `gh` uses it before any stored login.

Check:

```sh
gh api user --jq .login        # prints the machine account login
ssh -i ~/.ssh/fitally-agent -T git@github.com   # greets the machine account
```

## 6. Change the rulesets

Run these as yourself. First find the ruleset ids by name, and read the current state:

```sh
ruleset_id() { gh api repos/dkelsen/fitness-app/rulesets --jq ".[] | select(.name == \"$1\") | .id"; }
PRS_ID=$(ruleset_id "main: changes only through PRs")
CHECKS_ID=$(ruleset_id "main: checks must pass")
gh api "repos/dkelsen/fitness-app/rulesets/$PRS_ID" --jq '{name, bypass_actors, rules}'
gh api "repos/dkelsen/fitness-app/rulesets/$CHECKS_ID" --jq '.rules[].parameters.required_status_checks[].context'
```

A `PUT` replaces the whole ruleset, so each body below holds every rule, not only the changed ones.

### 6.1 "main: changes only through PRs": require code-owner review

Changes:

- **Require review from Code Owners**: on (`require_code_owner_review: true`).
- **Dismiss stale pull request approvals when new commits are pushed**: on (`dismiss_stale_reviews_on_push: true`). Without it, an agent could push a new commit after your approval. The old label gate also needed a new approval for each new commit.
- Required approvals stay at 0. Everything else stays as it is. The bypass list stays empty.

```sh
gh api -X PUT "repos/dkelsen/fitness-app/rulesets/$PRS_ID" --input - <<'EOF'
{
  "name": "main: changes only through PRs",
  "target": "branch",
  "enforcement": "active",
  "bypass_actors": [],
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    {
      "type": "pull_request",
      "parameters": {
        "allowed_merge_methods": ["merge", "squash", "rebase"],
        "dismiss_stale_reviews_on_push": true,
        "require_code_owner_review": true,
        "require_extra_approval_for_unattributed_changes": true,
        "require_last_push_approval": false,
        "required_approving_review_count": 0,
        "required_review_thread_resolution": false,
        "required_reviewers": []
      }
    }
  ]
}
EOF
```

Keep `require_last_push_approval` off. It needs an approval from someone other than the last pusher, so a PR where you push the migration last would need a second person.

### 6.2 "main: checks must pass": remove `owner-approval`

Change: remove the required check `owner-approval`. Its workflow is gone, so every PR would wait for it forever. The other five checks stay, all from GitHub Actions (`integration_id` 15368).

```sh
gh api -X PUT "repos/dkelsen/fitness-app/rulesets/$CHECKS_ID" --input - <<'EOF'
{
  "name": "main: checks must pass",
  "target": "branch",
  "enforcement": "active",
  "bypass_actors": [],
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    {
      "type": "required_status_checks",
      "parameters": {
        "do_not_enforce_on_create": false,
        "strict_required_status_checks_policy": false,
        "required_status_checks": [
          { "context": "Quick checks", "integration_id": 15368 },
          { "context": "Type check, lint and unit tests", "integration_id": 15368 },
          { "context": "End-to-end tests / firefox", "integration_id": 15368 },
          { "context": "Mutation testing (changed files)", "integration_id": 15368 },
          { "context": "No tests lost", "integration_id": 15368 }
        ]
      }
    }
  ]
}
EOF
```

### 6.3 New ruleset "main: only the owner merges"

Settings:

- Target: the default branch (`~DEFAULT_BRANCH`) only. Feature branches stay open to the machine account.
- Rule: **Restrict updates** (`update`). Only actors on the bypass list can update `main`. A merge updates `main`, so it blocks merges by everyone else.
- Bypass list: **Repository admin** role (`RepositoryRole`, `actor_id` 5), mode **For pull requests only** (`pull_request`). You are the only admin. You can merge PRs, but can't push to `main` directly.
- Keep it a separate ruleset. A bypass applies to every rule in its ruleset. On the other rulesets it would let you skip review and checks too.

```sh
gh api -X POST repos/dkelsen/fitness-app/rulesets --input - <<'EOF'
{
  "name": "main: only the owner merges",
  "target": "branch",
  "enforcement": "active",
  "bypass_actors": [
    { "actor_id": 5, "actor_type": "RepositoryRole", "bypass_mode": "pull_request" }
  ],
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    { "type": "update", "parameters": { "update_allows_fetch_and_merge": false } }
  ]
}
EOF
```

Check it in **Settings → Rules → Rulesets**: the bypass list must show **Repository admin**, "For pull requests only". If it shows another role, set it in the web page.

## 7. Test as the machine account

Do this after this PR is merged, in the agent environment, in a terminal, not through an agent. The Claude Code deny rules would block some of these commands, and the test is about GitHub's rules, not about Claude Code.

| #   | Test                                                    | How                                                                                                                                 | Expected                                                                                          |
| --- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| 1   | It can push a feature branch                            | `git switch -c test/machine-account origin/main`, change one line in `README.md`, commit, `git push -u origin test/machine-account` | The push works                                                                                    |
| 2   | It can't push to `main`                                 | `git push origin HEAD:main`                                                                                                         | Refused with `GH013: Repository rule violations`                                                  |
| 3   | It can't merge a PR                                     | `gh pr create --fill` from the branch of test 1. When the checks are green: `gh pr merge --squash`                                  | Refused by a repository rule                                                                      |
| 4   | A PR that touches a CODEOWNERS path needs your approval | On a new branch, change one line in `GLOSSARY.md`, push, `gh pr create --fill`. As yourself, open the PR when the checks are green  | The merge box says a code owner review is needed, and you can't merge. After you approve, you can |
| 5   | Code-owner review works with 0 required approvals       | Compare the PRs of tests 3 and 4, as yourself                                                                                       | The PR of test 3 can merge with no approval; the PR of test 4 can't until you approve             |
| 6   | A new push dismisses your approval                      | Push one more commit to the PR of test 4                                                                                            | Your approval is dismissed, and the merge box asks for review again                               |
| 7   | Signed commits show as Verified                         | `gh api repos/dkelsen/fitness-app/commits/<sha> --jq .commit.verification.verified`                                                 | `true`, and **Verified** next to the commit in GitHub                                             |

If test 5 fails (the PR of test 4 can merge without your approval), set `required_approving_review_count` to 1 in 6.1. Then every PR needs your approval, and code-owner review still makes it yours on sensitive files.

If test 3 merges, "Restrict updates" doesn't block merges. GitHub's docs imply that it does but don't say it in words. Then only the Claude Code deny rules stop agent merges. Revert the test merge and open an issue.

When done, close both test PRs without merging and delete their branches.

## 8. Rotate the token, and what to do if it leaks

**Rotation.** The token expires after 90 days, and GitHub emails the machine account before. Then:

1. As the machine account, open the token and click **Regenerate token**, again with 90 days. Or make a new token as in step 3.
2. Replace the token in the agent environment (`gh auth login --with-token` or `GH_TOKEN`).
3. Check with `gh api user --jq .login`.
4. Delete the old token if you made a new one.

**If the token or the SSH key leaks:**

1. Cut access at once, as yourself: remove the machine account from **Settings → Collaborators**. This stops the token and the key from reaching the repo.
2. As the machine account: delete the token (**Developer settings → Personal access tokens**) and both SSH keys (**SSH and GPG keys**).
3. Look at what happened: the machine account's **Settings → Security log**, the repo's recent branches, PRs, labels and workflow runs. Delete branches and close PRs that you don't know.
4. Find how it leaked, and fix that before you go on.
5. Make a new token and key (steps 3 and 4), and invite the account again (step 2).

The rulesets limit the damage: a leaked token can't push to `main`, merge, or change a sensitive file without your review. It can still push branches, open PRs, add labels and run workflows on PRs, with the repository secrets (see "Risk of the `workflow` scope" in step 3). If a workflow ran that you don't know, rotate those secrets too.
