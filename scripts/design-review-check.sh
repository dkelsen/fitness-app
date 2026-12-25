#!/usr/bin/env bash
set -uo pipefail

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0

mode="${1:-}"
input=""
[[ "$mode" == "--mark" ]] || input="$(cat)"

ui=(':(glob)src/**/*.svelte' ':(glob)src/**/*.css')

base=""
for ref in origin/main main; do
	if base="$(git merge-base "$ref" HEAD 2>/dev/null)"; then
		break
	fi
	base=""
done
[[ -n "$base" ]] || exit 0

ui_change() {
	git diff --no-ext-diff --no-color "$base" -- "${ui[@]}" || return 1
	local untracked
	untracked="$(git ls-files --others --exclude-standard -- "${ui[@]}")" || return 1
	if [[ -n "$untracked" ]]; then
		echo "$untracked"
		echo "$untracked" | git hash-object --stdin-paths || return 1
	fi
}

change="$(ui_change)" || exit 0
fingerprint=""
if [[ -n "$change" ]]; then
	fingerprint="$(printf '%s' "$change" | git hash-object --stdin)" || exit 0
fi

branch="$(git symbolic-ref --short -q HEAD || echo HEAD)"
reviewed_path="$(git rev-parse --git-path "design-review-fingerprint-${branch//\//-}")" || exit 0

session=""
if [[ "$input" =~ \"session_id\"[[:space:]]*:[[:space:]]*\"([A-Za-z0-9_-]+)\" ]]; then
	session="${BASH_REMATCH[1]}"
fi
session_path=""
if [[ -n "$session" ]]; then
	session_path="$(git rev-parse --git-path "design-review-session-$session")" || exit 0
fi

case "$mode" in
--mark)
	printf '%s\n' "$fingerprint" >"$reviewed_path"
	exit 0
	;;
--session-start)
	[[ -n "$session_path" ]] || exit 0
	find "$(dirname "$session_path")" -maxdepth 1 -name 'design-review-session-*' -mtime +7 -delete 2>/dev/null
	rm -f "$(git rev-parse --git-path design-review-fingerprint)"
	branches="$(git for-each-ref --format='%(refname:short)' refs/heads | tr '/' '-')"
	for file in "$(dirname "$reviewed_path")"/design-review-fingerprint-*; do
		[[ -e "$file" ]] || continue
		grep -qxF "${file##*/design-review-fingerprint-}" <<<"$branches" || rm -f "$file"
	done
	[[ -e "$session_path" ]] || printf '%s\n%s\n' "$branch" "$fingerprint" >"$session_path"
	exit 0
	;;
esac

if [[ "$input" =~ \"stop_hook_active\"[[:space:]]*:[[:space:]]*true ]]; then
	exit 0
fi

[[ -n "$fingerprint" ]] || exit 0

reviewed="$(cat "$reviewed_path" 2>/dev/null)"
[[ "$fingerprint" == "$reviewed" ]] && exit 0

if [[ -n "$session_path" && -f "$session_path" ]]; then
	touch "$session_path"
	{
		read -r start_branch
		read -r start_fingerprint
	} <"$session_path"
	if [[ "${start_branch:-}" == "$branch" && "${start_fingerprint:-}" == "$fingerprint" ]]; then
		exit 0
	fi
fi

{
	echo "The UI changed since the last design review."
	echo "Run the design-review skill before you hand over."
} >&2
exit 2
