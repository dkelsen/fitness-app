#!/usr/bin/env bash
set -uo pipefail

dry_run=""
[[ ${1:-} == --dry-run ]] && dry_run=1

current="$(git rev-parse --show-toplevel)" || exit 1
current="$(cd "$current" && pwd -P)" || exit 1
cwds="$(lsof -d cwd -Fn 2>/dev/null)" || cwds="unknown"
old_merges='map(select(.isCrossRepository | not))
	| if any(.state == "OPEN") then "open"
	else .[] | select(.state == "MERGED" and (.closedAt | fromdate) < now - 86400) | .headRefOid end'

rebuildable() {
	local name="${1%/}"
	case "$name" in
	.pi/npm | .pi/git) return 0 ;;
	esac
	case "${name##*/}" in
	node_modules | .svelte-kit | build | build-e2e | .output | .vercel | .netlify | .wrangler | .cloudflare) return 0 ;;
	test-results | playwright-report | .vitest | reports | .stryker-tmp | .DS_Store | Thumbs.db) return 0 ;;
	vite.config.*.timestamp-*) return 0 ;;
	esac
	return 1
}

reason_to_keep() {
	local path="$1" tip="$2" branch="$3" real files file heads head
	real="$(cd "$path" 2>/dev/null && pwd -P)" || { echo "cannot open its folder"; return; }
	[[ $real != "$current" ]] || { echo "current worktree"; return; }
	[[ -n $branch ]] || { echo "no branch"; return; }
	[[ $cwds != unknown ]] || { echo "could not list running processes"; return; }
	case $'\n'"$cwds"$'\n' in
	*$'\n'n"$real"$'\n'* | *$'\n'n"$real"/*) echo "a running process works in it"; return ;;
	esac
	files="$(git -C "$path" status --porcelain --untracked-files=normal --ignored)" || { echo "git failed"; return; }
	while IFS= read -r file; do
		[[ -z $file ]] && continue
		if [[ $file != '!! '* ]] || ! rebuildable "${file#'!! '}"; then
			echo "has files that would be lost: $file"
			return
		fi
	done <<<"$files"
	heads="$(gh pr list --head "$branch" --state all \
		--json state,headRefOid,isCrossRepository,closedAt --jq "$old_merges" 2>/dev/null)" ||
		{ echo "could not read the PR from GitHub"; return; }
	[[ $heads != open ]] || { echo "PR is open"; return; }
	while IFS= read -r head; do
		[[ -n $head ]] && git merge-base --is-ancestor "$tip" "$head" 2>/dev/null && return
	done <<<"$heads"
	echo "no PR with all its commits merged more than 24 hours ago"
}

handle() {
	local path="$1" tip="$2" branch="$3" locked="$4" reason verb="removed" note=""
	[[ -n $locked ]] && reason="locked" || reason="$(reason_to_keep "$path" "$tip" "$branch")"
	if [[ -z $reason && -n $dry_run ]]; then
		verb="would remove"
	elif [[ -z $reason ]]; then
		if ! git worktree remove "$path" 2>/dev/null; then
			reason="git could not remove it"
		elif [[ "$(git rev-parse "refs/heads/$branch" 2>/dev/null)" != "$tip" ]] ||
			! git branch --quiet -D "$branch" 2>/dev/null; then
			note=", but the local branch is still there"
		fi
	fi
	if [[ -n $reason ]]; then
		echo "kept $path ($branch): $reason"
	else
		echo "$verb $path ($branch): PR merged$note"
	fi
}

path="" tip="" branch="" locked="" main=1
while IFS= read -r -d '' entry; do
	case "$entry" in
	"worktree "*) path="${entry#worktree }" ;;
	"HEAD "*) tip="${entry#HEAD }" ;;
	"branch refs/heads/"*) branch="${entry#branch refs/heads/}" ;;
	locked*) locked=1 ;;
	"")
		[[ -n $main ]] || handle "$path" "$tip" "$branch" "$locked"
		path="" tip="" branch="" locked="" main=""
		;;
	esac
done < <(git worktree list --porcelain -z)

[[ -n $dry_run ]] || git worktree prune
