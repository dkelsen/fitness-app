#!/usr/bin/env bash
set -uo pipefail

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

if [[ -z "$(git status --porcelain --untracked-files=no)" ]]; then
	exit 0
fi

if ! output="$(pnpm check 2>&1 && pnpm test:unit 2>&1)"; then
	{
		echo "The type check or the unit tests fail. Fix them before you stop."
		echo "$output" | tail -n 60
	} >&2
	exit 2
fi
