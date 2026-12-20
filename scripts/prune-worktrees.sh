#!/usr/bin/env bash
set -euo pipefail

dry_run=""
[[ ${1:-} == --dry-run ]] && dry_run=1

current="$(git rev-parse --show-toplevel)"
current="$(cd "$current" && pwd -P)"

report() {
	local verb="$1" path="$2" branch="$3" reason="$4"
	if [[ $verb == removed && -n $dry_run ]]; then
		verb="would remove"
	fi
	if [[ -n $branch ]]; then
		echo "$verb $path ($branch): $reason"
	else
		echo "$verb $path: $reason"
	fi
}

pr_states() {
	gh pr list --head "$1" --state all --json state,headRefOid --jq '.[] | "\(.state) \(.headRefOid)"'
}

decide() {
	local path="$1" branch="$2" tip="$3" states state oid merged="" closed=""
	if [[ -n "$(git -C "$path" status --porcelain)" ]]; then
		echo "kept|uncommitted or untracked changes"
		return
	fi
	if ! states="$(pr_states "$branch")"; then
		echo "kept|could not read the PR from GitHub"
		return
	fi
	if [[ -z $states ]]; then
		echo "kept|no PR"
		return
	fi
	if grep -q '^OPEN ' <<<"$states"; then
		echo "kept|PR is open"
		return
	fi
	while read -r state oid; do
		if git merge-base --is-ancestor "$tip" "$oid" 2>/dev/null; then
			[[ $state == MERGED ]] && merged=1
			[[ $state == CLOSED ]] && closed=1
		fi
	done <<<"$states"
	if [[ -n $merged ]]; then
		echo "removed|PR merged"
	elif [[ -z $closed ]]; then
		echo "kept|the branch has commits that are not in its PR"
	elif [[ -n "$(git rev-list "$tip" --not --remotes)" ]]; then
		echo "kept|PR closed, but the branch has commits that are not on the remote"
	else
		echo "removed|PR closed"
	fi
}

handle() {
	local path="$1" tip="$2" branch="$3" locked="$4" prunable="$5" first="$6" verdict
	if [[ -n $first ]]; then
		report kept "$path" "$branch" "main checkout"
		return
	fi
	if [[ -n $prunable ]]; then
		report removed "$path" "$branch" "directory is gone"
		return
	fi
	if [[ "$(cd "$path" && pwd -P)" == "$current" ]]; then
		report kept "$path" "$branch" "current worktree"
		return
	fi
	if [[ -z $branch ]]; then
		report kept "$path" "" "no branch"
		return
	fi
	if [[ -n $locked ]]; then
		report kept "$path" "$branch" "locked"
		return
	fi
	verdict="$(decide "$path" "$branch" "$tip")"
	if [[ ${verdict%%|*} == removed && -z $dry_run ]]; then
		if ! git worktree remove "$path" 2>/dev/null; then
			verdict="kept|git could not remove it"
		else
			git branch --quiet -D "$branch"
		fi
	fi
	report "${verdict%%|*}" "$path" "$branch" "${verdict#*|}"
}

path="" tip="" branch="" locked="" prunable="" first=1
while IFS= read -r entry; do
	case "$entry" in
	"worktree "*) path="${entry#worktree }" ;;
	"HEAD "*) tip="${entry#HEAD }" ;;
	"branch refs/heads/"*) branch="${entry#branch refs/heads/}" ;;
	locked*) locked=1 ;;
	prunable*) prunable=1 ;;
	"")
		[[ -n $path ]] && handle "$path" "$tip" "$branch" "$locked" "$prunable" "$first"
		path="" tip="" branch="" locked="" prunable="" first=""
		;;
	esac
done < <(git worktree list --porcelain && echo)

[[ -n $dry_run ]] || git worktree prune
