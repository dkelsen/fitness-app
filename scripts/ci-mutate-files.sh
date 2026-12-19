#!/usr/bin/env bash
set -euo pipefail

range="${1:-origin/main...HEAD}"

globs="$(node -e '
const { mutate } = JSON.parse(require("node:fs").readFileSync("stryker.config.json", "utf8"));
for (const glob of mutate) console.log(glob);
')"
changed="$(git diff --name-only --no-renames --diff-filter=d "$range")"

include=()
exclude=()
while IFS= read -r glob; do
	pattern="${glob//\*\*\//*}"
	if [[ $pattern == !* ]]; then
		exclude+=("${pattern#!}")
	else
		include+=("$pattern")
	fi
done <<<"$globs"

matches() {
	local path="$1" pattern
	shift
	for pattern in "$@"; do
		# shellcheck disable=SC2254 # The pattern is a glob from stryker.config.json.
		case "$path" in
		$pattern) return 0 ;;
		esac
	done
	return 1
}

files=()
while IFS= read -r path; do
	[[ -n $path ]] || continue
	if matches "$path" ${include[@]+"${include[@]}"} &&
		! matches "$path" ${exclude[@]+"${exclude[@]}"}; then
		files+=("$path")
	fi
done <<<"$changed"

(
	IFS=,
	echo "${files[*]-}"
)
