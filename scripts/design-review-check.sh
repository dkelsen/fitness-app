#!/usr/bin/env bash
set -uo pipefail

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0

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
saved_path="$(git rev-parse --git-path design-review-fingerprint)" || exit 0

if [[ "${1:-}" == "--mark" ]]; then
	printf '%s\n' "$fingerprint" >"$saved_path"
	exit 0
fi

input="$(cat)"
if [[ "$input" =~ \"stop_hook_active\"[[:space:]]*:[[:space:]]*true ]]; then
	exit 0
fi

[[ -n "$fingerprint" ]] || exit 0

saved="$(cat "$saved_path" 2>/dev/null)"
[[ "$fingerprint" == "$saved" ]] && exit 0

{
	echo "The UI changed since the last design review."
	echo "Run the design-review skill before you hand over."
} >&2
exit 2
