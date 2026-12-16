#!/usr/bin/env bash
# Fail when a change edits or removes a shipped starter Exercise, compared with a base commit.
#
#   scripts/check-starters-frozen.sh [base]     base defaults to origin/main
#
# Starting records are frozen once shipped (ADR 0001, "Starting records"): Devices build
# them from the app's own copy, so an edited or removed starter makes Devices on different
# versions show different data. src/lib/exercises/starters.shipped.jsonl has one line per
# shipped starter (src/lib/exercises/starters-shipped.test.ts keeps it the same as
# starters.ts). Every line in the base must still be in the change. New lines may be added.
# To fix a shipped value, write a real change through the change log instead.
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
