#!/usr/bin/env bash
set -euo pipefail

range="${1:-origin/main...HEAD}"
from="${range%%..*}"

code() {
	echo "$1" >&2
	echo true
	exit 0
}

if [[ $from =~ ^0+$ ]] || ! git cat-file -e "$from^{commit}" 2>/dev/null; then
	code "Cannot compare: $from is not in the history. Treating the change as code."
fi

files="$(git diff --name-only --no-renames "$range")"
if [[ -z $files ]]; then
	code "No files changed. Treating the change as code."
fi

app=()
while IFS= read -r path; do
	case "$path" in
	*.md | docs/* | .agents/* | .claude/* | skills-lock.json) ;;
	*) app+=("$path") ;;
	esac
done <<<"$files"

if ((${#app[@]})); then
	echo "Code changed:" >&2
	printf '  %s\n' "${app[@]}" >&2
	echo true
else
	echo "Only docs or agent files changed." >&2
	echo false
fi
