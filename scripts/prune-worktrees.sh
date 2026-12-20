#!/usr/bin/env bash
set -uo pipefail

dry_run=""
[[ ${1:-} == --dry-run ]] && dry_run=1

current="$(git rev-parse --show-toplevel)" || exit 1
current="$(cd "$current" && pwd -P)" || exit 1
lock="$(git rev-parse --git-common-dir)/prune-worktrees.lock" || exit 1
stale="$lock.stale.$$"
if [[ -n "$(find "$lock" -maxdepth 0 -mmin +60 2>/dev/null)" ]] && mv "$lock" "$stale" 2>/dev/null; then
	if [[ -z "$(find "$stale" -maxdepth 0 -mmin +60 2>/dev/null)" ]] && mkdir "$lock" 2>/dev/null; then
		mv "$stale/pid" "$lock/pid" 2>/dev/null
	fi
	rm -rf "$stale"
fi
if ! mkdir "$lock" 2>/dev/null; then
	echo "another prune run is going; skipped"
	exit 0
fi
echo $$ >"$lock/pid"
trap '[[ "$(cat "$lock/pid" 2>/dev/null)" == $$ ]] && rm -rf "$lock"' EXIT
owner="$(gh repo view --json owner --jq .owner.login 2>/dev/null)" || owner=""
cwds="$(lsof -d cwd -Fn 2>/dev/null)" || cwds="unknown"
now="$(date -u +%s)"
cutoff="$(date -u -d "@$((now - 86400))" +%Y-%m-%dT%H:%M:%SZ 2>/dev/null ||
	date -u -r "$((now - 86400))" +%Y-%m-%dT%H:%M:%SZ)"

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

rebuildable() {
	local name="${1%/}"
	case "${name##*/}" in
	node_modules | .svelte-kit | build | build-e2e | .output | .vercel | .netlify | .wrangler | .cloudflare) return 0 ;;
	test-results | playwright-report | .vitest | reports | .stryker-tmp | .DS_Store | Thumbs.db) return 0 ;;
	vite.config.*.timestamp-*) return 0 ;;
	esac
	return 1
}

in_use() {
	local path="$1" line
	while IFS= read -r line; do
		[[ $line == n* ]] || continue
		line="${line#n}"
		[[ $line == "$path" || $line == "$path"/* ]] && return 0
	done <<<"$cwds"
	return 1
}

decide() {
	local path="$1" branch="$2" tip="$3" changes ignored entry states state oid from closed_at unpushed
	local merged="" closed="" recent="" found=""
	changes="$(git -C "$path" status --porcelain)" || { echo "kept|git failed"; return; }
	if [[ -n $changes ]]; then
		echo "kept|uncommitted or untracked changes"
		return
	fi
	ignored="$(git -C "$path" ls-files --others --ignored --exclude-standard --directory)" || {
		echo "kept|git failed"
		return
	}
	while IFS= read -r entry; do
		if [[ -n $entry ]] && ! rebuildable "$entry"; then
			echo "kept|ignored file that is not build output: $entry"
			return
		fi
	done <<<"$ignored"
	if [[ -z $owner ]] || ! states="$(gh pr list --head "$branch" --state all \
		--json state,headRefOid,headRepositoryOwner,closedAt \
		--jq '.[] | "\(.state) \(.headRefOid) \(.headRepositoryOwner.login) \(.closedAt)"')"; then
		echo "kept|could not read the PR from GitHub"
		return
	fi
	while read -r state oid from closed_at; do
		[[ -n $state && $from == "$owner" ]] || continue
		found=1
		if [[ $state == OPEN ]]; then
			echo "kept|PR is open"
			return
		fi
		git merge-base --is-ancestor "$tip" "$oid" 2>/dev/null || continue
		if [[ ! $closed_at < $cutoff ]]; then
			recent=1
			continue
		fi
		[[ $state == MERGED ]] && merged=1
		[[ $state == CLOSED ]] && closed=1
	done <<<"$states"
	if [[ -z $found ]]; then
		echo "kept|no PR"
	elif [[ -n $merged ]]; then
		echo "removed|PR merged"
	elif [[ -n $recent ]]; then
		echo "kept|PR closed less than 24 hours ago"
	elif [[ -z $closed ]]; then
		echo "kept|the branch has commits that are not in its PR"
	elif ! unpushed="$(git rev-list "$tip" --not --remotes)"; then
		echo "kept|git failed"
	elif [[ -n $unpushed ]]; then
		echo "kept|PR closed, but the branch has commits that are not on the remote"
	else
		echo "removed|PR closed"
	fi
}

handle() {
	local path="$1" tip="$2" branch="$3" locked="$4" prunable="$5" first="$6" verdict real
	if [[ -n $first ]]; then
		report kept "$path" "$branch" "main checkout"
		return
	fi
	if [[ -n $prunable ]]; then
		report removed "$path" "$branch" "directory is gone"
		return
	fi
	if ! real="$(cd "$path" && pwd -P)"; then
		report kept "$path" "$branch" "could not resolve its path"
		return
	fi
	if [[ $real == "$current" ]]; then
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
	if [[ $cwds == unknown ]]; then
		report kept "$path" "$branch" "could not list running processes"
		return
	fi
	if in_use "$real"; then
		report kept "$path" "$branch" "a running process works in it"
		return
	fi
	verdict="$(decide "$path" "$branch" "$tip")"
	if [[ ${verdict%%|*} == removed && -z $dry_run ]]; then
		if ! git worktree remove "$path" 2>/dev/null; then
			verdict="kept|git could not remove it"
		elif ! git branch --quiet -D "$branch" 2>/dev/null; then
			verdict="removed|${verdict#*|}, but git could not delete the local branch"
		fi
	fi
	report "${verdict%%|*}" "$path" "$branch" "${verdict#*|}"
}

path="" tip="" branch="" locked="" prunable="" first=1
while IFS= read -r -d '' entry; do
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
done < <(git worktree list --porcelain -z)

[[ -n $dry_run ]] || git worktree prune
