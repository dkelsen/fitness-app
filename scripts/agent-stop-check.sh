#!/usr/bin/env bash
# Claude Code runs this when the agent wants to stop (the Stop hook in
# .claude/settings.json). When the working tree has changes, it runs the type
# check and the unit tests. If they fail, it exits 2: Claude Code then shows the
# output to the agent, and the agent keeps working until they pass.
set -uo pipefail

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

# Nothing changed since the last commit: nothing new to check. CI checks commits.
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
