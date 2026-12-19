#!/usr/bin/env bash
set -euo pipefail

base="${1:-origin/main}"
merge_base="$(git merge-base "$base" HEAD)"

count() {
	{ grep -oE "$1" || true; } | wc -l | tr -d ' '
}
tests() { count '\b(it|test)(\.(each|concurrent|only|serial)(\([^)]*\))?)?\('; }
asserts() { count '\bexpect(\.[a-zA-Z]+)?\('; }
skips() { count '\.(skip|todo|fixme)\('; }

feature_tests() {
	awk '
		/^[[:space:]]*(Scenario Outline|Scenario Template):/ { examples = 0; next }
		/^[[:space:]]*(Scenario|Example):/ { n++; examples = 0; next }
		/^[[:space:]]*(Examples|Scenarios):/ { examples = 1; header = 1; next }
		examples && /^[[:space:]]*\|/ { if (header) header = 0; else n++; next }
		/^[[:space:]]*(#|@|$)/ { next }
		{ examples = 0 }
		END { print n + 0 }
	'
}
scenario_asserts() {
	awk '
		/^[[:space:]]*("""|```)/ {
			marker = $0
			sub(/^[[:space:]]*/, "", marker)
			marker = substr(marker, 1, 3)
			if (fence == "") fence = marker
			else if (fence == marker) fence = ""
			next
		}
		fence != "" { next }
		/^[[:space:]]*(Feature|Rule|Background|Scenario|Scenario Outline|Scenario Template|Example):/ {
			name = $0
			sub(/^[^:]*:[[:space:]]*/, "", name)
			sub(/[[:space:]]+$/, "", name)
			if (!(name in n)) { order[++count] = name; n[name] = 0 }
			checking = 0
			next
		}
		/^[[:space:]]*Then[[:space:]]/ { n[name]++; checking = 1; next }
		/^[[:space:]]*(And|But|\*)[[:space:]]/ { if (checking) n[name]++; next }
		/^[[:space:]]*(Given|When)[[:space:]]/ { checking = 0 }
		END { for (i = 1; i <= count; i++) printf "%s\t%d\n", order[i], n[order[i]] }
	'
}
feature_asserts() { scenario_asserts | awk -F '\t' '{ n += $2 } END { print n + 0 }'; }
feature_skips() {
	{ grep -E '^[[:space:]]*@' || true; } | sed 's/#.*//' | tr -s ' \t@' '\n' |
		{ grep -ixcE 'skip|todo|wip|fails|failing|should-fail' || true; }
}
lost_scenario_asserts() {
	awk -F '\t' '
		NR == FNR { before[$1] = $2; order[++count] = $1; next }
		{ after[$1] = $2 }
		($1 in before) && $2 < before[$1] { printf "asserts in \"%s\" went from %d to %d\n", $1, before[$1], $2 }
		END {
			for (i = 1; i <= count; i++) {
				name = order[i]
				if (!(name in after) && before[name] > 0) {
					printf "Scenario \"%s\" was renamed or removed: asserts went from %d to 0\n", name, before[name]
				}
			}
		}
	' <(scenario_asserts <<<"$1") <(scenario_asserts <<<"$2")
}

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
	if [[ $path == *.feature ]]; then
		while IFS= read -r lost; do
			problems+=("$path: $lost")
		done < <(lost_scenario_asserts "$before" "$after")
	fi
done < <(git diff --name-status -M "$merge_base" -- '*.test.ts' '*.spec.ts' '*.e2e.ts' '*.steps.ts' '*.feature')

if ((${#problems[@]})); then
	echo "This change weakens the tests:" >&2
	printf '  %s\n' "${problems[@]}" >&2
	echo "If that is intended, the owner adds the label \"tests-reduced\" to the PR." >&2
	exit 1
fi
echo "Tests kept: no test file lost tests or assertions."
