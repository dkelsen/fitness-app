#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C

base="${1:-origin/main}"
merge_base="$(git merge-base "$base" HEAD)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

code_tests() {
	awk '
		function title(text, quote, end) {
			quote = substr(text, 1, 1)
			if (quote !~ /["`\047]/) return ""
			text = substr(text, 2)
			end = index(text, quote)
			return end ? substr(text, 1, end - 1) : text
		}
		pending && /^[[:space:]]*\]\)\(/ {
			name = $0
			sub(/^[[:space:]]*\]\)\(/, "", name)
			print title(name)
			pending--
		}
		{
			line = $0
			while (match(line, /(^|[^[:alnum:]_])(it|test)(\.(each|concurrent|only|serial)(\([^)]*\))?)?\(/)) {
				line = substr(line, RSTART + RLENGTH)
				if (title(line) != "") print title(line)
				else pending++
			}
		}
		END { while (pending-- > 0) print "" }
	'
}
feature_tests() {
	awk '
		{ sub(/^[[:space:]]+/, ""); sub(/[[:space:]]+$/, "") }
		/^(Scenario Outline|Scenario Template|Scenario|Example):/ {
			outline = /^Scenario (Outline|Template):/
			examples = 0
			name = $0
			sub(/^[^:]*:[[:space:]]*/, "", name)
			if (!outline) print name
			next
		}
		/^(Examples|Scenarios):/ { examples = 1; header = 1; next }
		examples && /^\|/ { if (header) header = 0; else { gsub(/[[:space:]]+/, " "); print name " " $0 }; next }
		/^(#|@|$)/ { next }
		{ examples = 0 }
	'
}
code_skips() { { grep -oE '\.(skip|todo|fixme|only)(\.each)?\(' || true; } | wc -l; }
feature_skips() {
	{ grep -E '^[[:space:]]*@' || true; } | sed 's/#.*//' | tr -s ' \t@' '\n' |
		{ grep -ixcE 'skip|todo|wip|fails|failing|should-fail' || true; }
}

problems=()
skip_problems=()
new_skips=0
i=0
: >"$tmp/added"
while IFS=$'\t' read -r status old new; do
	path="${new:-$old}"
	if [[ $status == D ]]; then
		problems+=("$path: deleted")
		continue
	fi
	kind=code
	[[ $path == *.feature ]] && kind=feature
	i=$((i + 1))
	: >"$tmp/old"
	[[ $status == A ]] || git show "$merge_base:$old" >"$tmp/old"
	"${kind}_tests" <"$tmp/old" | sort >"$tmp/$i.before"
	"${kind}_tests" <"$path" | sort >"$tmp/$i.after"
	comm -13 "$tmp/$i.before" "$tmp/$i.after" | sed '/^$/d' >>"$tmp/added"
	printf '%s' "$path" >"$tmp/$i.path"
	b="$("${kind}_skips" <"$tmp/old")"
	a="$("${kind}_skips" <"$path")"
	new_skips=$((new_skips + a - b))
	((a <= b)) || skip_problems+=("$path: skipped or only tests went from $((b)) to $((a))")
done < <(git diff --name-status -M "$merge_base" -- '*.test.ts' '*.spec.ts' '*.e2e.ts' '*.feature')

sort -o "$tmp/added" "$tmp/added"
for ((n = 1; n <= i; n++)); do
	b=$(($(wc -l <"$tmp/$n.before")))
	a=$(($(wc -l <"$tmp/$n.after")))
	moved=$(($(comm -23 "$tmp/$n.before" "$tmp/$n.after" | comm -12 - "$tmp/added" | wc -l)))
	((b - a <= moved)) || problems+=("$(cat "$tmp/$n.path"): tests went from $b to $a")
	comm -23 "$tmp/$n.before" "$tmp/$n.after" | comm -13 - "$tmp/added" >"$tmp/rest"
	mv "$tmp/rest" "$tmp/added"
done
((new_skips <= 0)) || problems+=("${skip_problems[@]}")

if ((${#problems[@]})); then
	echo "This change weakens the tests:" >&2
	printf '  %s\n' "${problems[@]}" >&2
	if [[ -n ${PR_NUMBER:-} ]] && "$(dirname "${BASH_SOURCE[0]}")/owner-approved.sh"; then
		echo "The Owner approved this commit, so the check passes."
		exit 0
	fi
	echo "If that is intended, the PR needs the Owner's approving review in GitHub, on its newest commit." >&2
	exit 1
fi
echo "Tests kept: no tests were lost or skipped."
