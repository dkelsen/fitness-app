# Git

Production deploys from `main`, and GitHub blocks direct pushes to it.

**Owner approval**: agents edit any file without asking. A PR that changes a file in `scripts/sensitive-files.txt` merges only after the human approves its newest commit with the label `owner-approved` ([checks.md](checks.md)). Agents never add that label or set the `owner-approval` status.

**Before you create a worktree**, run `scripts/prune-worktrees.sh`. It removes a worktree and its local branch only when the PR merged more than 24 hours ago with every commit in it, no file would be lost (build output doesn't count) and no running process works there. It keeps every other worktree and prints the reason.

**Before you work again in a worktree whose PR is merged**, run `git worktree lock <path>`, and `git worktree unlock <path>` when you finish. The script doesn't see a session that edits files by absolute path.
