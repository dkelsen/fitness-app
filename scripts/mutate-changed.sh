#!/usr/bin/env bash
set -euo pipefail

scripts="$(dirname "$0")"
files="$("$scripts/ci-mutate-files.sh" "${1:-origin/main...HEAD}")"
if [[ -z $files ]]; then
	echo "No changed line to mutate. Skipping Stryker."
	exit 0
fi
echo "Lines to mutate: $files"

config="$(mktemp -d)/stryker.config.json"
"$scripts/stryker-pr-config.sh" "$config"
exec pnpm exec stryker run "$config" --mutate "$files"
