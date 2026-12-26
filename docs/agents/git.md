# Git

Production deploys from `main`, and GitHub blocks direct pushes to it.

**Owner approval**: agents edit any file without asking. A PR that changes a file that `.github/CODEOWNERS` lists needs the human's approving review of its newest commit before it merges ([checks.md](checks.md#owner-approval)). Only the human approves and merges. Agents never approve a PR or act on GitHub as the human to get past this rule.

**Before you create a worktree**, run `scripts/prune-worktrees.sh`. It removes a worktree and its local branch only when the PR merged more than 24 hours ago with every commit in it, no file would be lost (build output doesn't count) and no running process works there. It keeps every other worktree and prints the reason.

**Before you work again in a worktree whose PR is merged**, run `git worktree lock <path>`, and `git worktree unlock <path>` when you finish. The script doesn't see a session that edits files by absolute path.

**After you create a worktree**, run this command in it. It copies the last mutation result, so the first Stryker run tests only the changed code instead of every mutant (12 to 24 minutes). It does nothing when the main checkout has no result.

```sh
main="$(git worktree list --porcelain | sed -n '1s/^worktree //p')"
[ ! -f "$main/reports/stryker-incremental.json" ] || { mkdir -p reports && cp "$main/reports/stryker-incremental.json" reports/; }
```
