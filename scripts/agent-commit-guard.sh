#!/usr/bin/env bash
# Claude Code runs this before every Bash call (the PreToolUse hook in
# .claude/settings.json). When the call is a git commit that would include a
# decision or an agent-instruction file, it answers "ask": Claude Code then shows
# the command to the human, who approves or declines it. Any other call passes.
#
# Why: the git-workflow skill says these files are committed only after the human
# approves the exact diff. Agents read "move it to the PR" as that approval and
# committed wording the human had never seen. This makes the approval a prompt.
set -uo pipefail

input="$(cat)"
command="$(jq -r '.tool_input.command // ""' <<<"$input")"
cwd="$(jq -r '.cwd // empty' <<<"$input")"
cd "${cwd:-${CLAUDE_PROJECT_DIR:-.}}" 2>/dev/null || exit 0

# A git commit, also with options before "commit" (git -C dir commit, git -c k=v commit).
commit_re='(^|[;&|({[:space:]])git([[:space:]]+-[Cc][[:space:]]+[^[:space:]]+|[[:space:]]+--?[a-zA-Z][^[:space:]]*)*[[:space:]]+commit([[:space:]]|$)'
[[ $command =~ $commit_re ]] || exit 0

# Decisions and agent instructions (the git-workflow skill's first two rows).
protected_re='^(GLOSSARY\.md|docs/adr/|(.*/)?AGENTS\.md|(.*/)?CLAUDE\.md|skills-lock\.json|\.agents/skills/|\.claude/skills/|\.claude/settings)'

# Changed files: staged ones always count. Unstaged and untracked ones count when
# the command names them or stages everything (git add -A / . / -u, commit -a).
staged="$(git diff --cached --name-only 2>/dev/null)"
dirty="$(git status --porcelain --untracked-files=all 2>/dev/null | cut -c4- | sed 's/.* -> //')"
stages_all_re='git[[:space:]]+add[[:space:]]+(-A|--all|-u|--update|\.)([[:space:]]|$)|commit[[:space:]]+(-[a-zA-Z]*a[a-zA-Z]*|--all)([[:space:]]|$)'

hits=()
while IFS= read -r file; do
	[[ -n $file && $file =~ $protected_re ]] || continue
	if grep -qxF -- "$file" <<<"$staged" ||
		[[ $command == *"$file"* || $command =~ $stages_all_re ]]; then
		hits+=("$file")
	fi
done < <(printf '%s\n%s\n' "$staged" "$dirty" | sort -u)

((${#hits[@]})) || exit 0

reason="This commit includes files the human must approve first: ${hits[*]}. Show the human the exact diff, and commit only after they approve that text."
jq -n --arg reason "$reason" '{
	hookSpecificOutput: {
		hookEventName: "PreToolUse",
		permissionDecision: "ask",
		permissionDecisionReason: $reason
	}
}'
