#!/usr/bin/env bash
# Fail when a commit on this branch credits an AI agent.
#
#   scripts/check-commit-trailers.sh [base]     base defaults to origin/main
#
# The conventional-git skill forbids AI attribution in commits: a Co-authored-by
# trailer for Claude or any anthropic.com address, or the "Generated with
# [Claude Code]" line. Claude Code adds them unless .claude/settings.json turns
# them off, and a squash merge copies them onto main. Only the commits since the
# merge base count, so old commits on main never fail a PR.
set -euo pipefail

base="${1:-origin/main}"
merge_base="$(git merge-base "$base" HEAD)"

pattern='^co-authored-by:.*(claude|anthropic\.com)|generated with \[claude code\]'

problems=()
while read -r sha; do
	if grep -qiE "$pattern" <<<"$(git log -1 --format=%B "$sha")"; then
		problems+=("$(git log -1 --format='%h %s' "$sha")")
	fi
done < <(git rev-list "$merge_base..HEAD")

if ((${#problems[@]})); then
	echo "These commits credit an AI agent (see the conventional-git skill):" >&2
	printf '  %s\n' "${problems[@]}" >&2
	echo "Remove the trailer with an interactive rebase (reword), then force-push the branch." >&2
	exit 1
fi
echo "Commit trailers: no commit credits an AI agent."
