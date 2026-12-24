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

gap=3

ranges() {
	git diff -U0 --no-renames "$range" -- "$1" | awk -v path="$1" -v gap="$gap" '
		/^new file mode/ { whole = 1 }
		/^@@ / {
			split($3, added, ",")
			start = substr(added[1], 2) + 0
			count = (2 in added) ? added[2] + 0 : 1
			if (count == 0) next
			end = start + count - 1
			if (n > 0 && start <= last + gap + 1) {
				if (end > last) last = end
				next
			}
			if (n > 0) print path ":" first "-" last
			first = start
			last = end
			n++
		}
		END {
			if (whole) print path
			else if (n > 0) print path ":" first "-" last
		}
	'
}

files=()
while IFS= read -r path; do
	[[ -n $path ]] || continue
	if matches "$path" ${include[@]+"${include[@]}"} &&
		! matches "$path" ${exclude[@]+"${exclude[@]}"}; then
		while IFS= read -r entry; do
			[[ -n $entry ]] && files+=("$entry")
		done < <(ranges "$path")
	fi
done <<<"$changed"

(
	IFS=,
	echo "${files[*]-}"
)
