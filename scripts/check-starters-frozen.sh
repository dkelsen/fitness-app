#!/usr/bin/env bash
set -euo pipefail

base="${1:-origin/main}"
file=src/lib/exercises/starters.shipped.jsonl
merge_base="$(git merge-base "$base" HEAD)"

shipped="$(git show "$merge_base:$file" 2>/dev/null || true)"
current="$(cat "$file" 2>/dev/null || true)"

lost=()
while IFS= read -r line; do
	[[ -n $line ]] || continue
	grep -qxF -- "$line" <<<"$current" || lost+=("$line")
done <<<"$shipped"

if ((${#lost[@]})); then
	echo "This change edits or removes shipped starter Exercises ($file):" >&2
	printf '  %s\n' "${lost[@]}" >&2
	echo "Shipped starters are frozen. Add new starters, or fix a value with a real change." >&2
	exit 1
fi
echo "Starters frozen: every shipped starter is unchanged."
