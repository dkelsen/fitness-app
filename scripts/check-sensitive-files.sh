#!/usr/bin/env bash
set -euo pipefail

base="${1:-origin/main}"
list="scripts/sensitive-files.txt"
merge_base="$(git merge-base "$base" HEAD)"

patterns() {
	git show "$merge_base:$list" 2>/dev/null || true
	git show "HEAD:$list" 2>/dev/null || true
}

globs=()
while IFS= read -r line; do
	[[ -z $line || $line == \#* ]] && continue
	globs+=("$line")
done < <(patterns | sort -u)

matches=()
while IFS= read -r file; do
	for glob in "${globs[@]}"; do
		# shellcheck disable=SC2254 # The pattern is a glob from scripts/sensitive-files.txt.
		case "$file" in
		$glob)
			matches+=("$file")
			break
			;;
		esac
	done
done < <(git diff --name-only --no-renames "$merge_base" HEAD)

if ((${#matches[@]})); then
	echo "This change touches sensitive files:" >&2
	printf '  %s\n' "${matches[@]}" >&2
	echo "The owner reviews them in the PR, then adds the label \"owner-approved\"." >&2
	exit 1
fi
echo "No sensitive files changed."
