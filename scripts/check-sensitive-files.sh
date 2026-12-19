#!/usr/bin/env bash
set -euo pipefail

base="${1:-origin/main}"
head="${2:-HEAD}"
list="scripts/sensitive-files.txt"
merge_base="$(git merge-base "$base" "$head")"

globs=(
	.github/workflows/owner-approval.yml
	scripts/check-sensitive-files.sh
	scripts/sensitive-files.txt
)
while IFS= read -r line; do
	[[ -z $line || $line == \#* ]] && continue
	globs+=("$line")
done < <({
	git show "$merge_base:$list" 2>/dev/null || true
	git show "$head:$list" 2>/dev/null || true
} | sort -u)

matches=()
while IFS= read -r -d '' file; do
	for glob in "${globs[@]}"; do
		# shellcheck disable=SC2254 # The pattern is a glob from scripts/sensitive-files.txt.
		case "$file" in
		$glob)
			matches+=("$file")
			break
			;;
		esac
	done
done < <(git diff -z --name-only --no-renames "$base...$head")

if ((${#matches[@]})); then
	echo "This change touches sensitive files:" >&2
	printf '  %s\n' "${matches[@]}" >&2
	echo "The owner reviews them in the PR, then adds the label \"owner-approved\"." >&2
	exit 1
fi
echo "No sensitive files changed."
