#!/usr/bin/env bash
set -euo pipefail

base="${1:-origin/main}"
merge_base="$(git merge-base "$base" HEAD)"

count() {
	{ grep -oE "$1" || true; } | wc -l | tr -d ' '
}
tests() {
	count '\b((it|test)(\.(each|concurrent|only|serial)(\([^)]*\))?)?|(Scenario|ScenarioOutline)(\.only)?)\('
}
asserts() { count '\bexpect(\.[a-zA-Z]+)?\('; }
skips() { count '\.(skip|todo|fixme)\('; }

feature_tests() {
	awk '
		/^[[:space:]]*(Scenario|Scenario Outline|Scenario Template|Example):/ { n++; examples = 0; next }
		/^[[:space:]]*(Examples|Scenarios):/ { examples = 1; header = 1; next }
		examples && /^[[:space:]]*\|/ { if (header) header = 0; else n++; next }
		/^[[:space:]]*(#|$)/ { next }
		{ examples = 0 }
		END { print n + 0 }
	'
}
feature_asserts() { echo 0; }
feature_skips() { count '(^|[[:space:]])@ignore\b'; }

problems=()
while IFS=$'\t' read -r status old new; do
	case "$status" in
	D)
		problems+=("$old: deleted")
		continue
		;;
	R*) path="$new" ;;
	M) path="$old" ;;
	*) continue ;;
	esac
	before="$(git show "$merge_base:$old")"
	after="$(cat "$path")"
	prefix=""
	[[ $path == *.feature ]] && prefix="feature_"
	for kind in tests asserts skips; do
		b="$("$prefix$kind" <<<"$before")"
		a="$("$prefix$kind" <<<"$after")"
		if [[ $kind == skips && $a -gt $b ]]; then
			problems+=("$path: skipped tests went from $b to $a")
		elif [[ $kind != skips && $a -lt $b ]]; then
			problems+=("$path: $kind went from $b to $a")
		fi
	done
done < <(git diff --name-status -M "$merge_base" -- '*.test.ts' '*.spec.ts' '*.e2e.ts' '*.feature')

if ((${#problems[@]})); then
	echo "This change weakens the tests:" >&2
	printf '  %s\n' "${problems[@]}" >&2
	echo "If that is intended, the owner adds the label \"tests-reduced\" to the PR." >&2
	exit 1
fi
echo "Tests kept: no test file lost tests or assertions."
