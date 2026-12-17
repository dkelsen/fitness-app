#!/usr/bin/env bash
# Claude Code runs this after the agent edits or writes a file (the PostToolUse
# hook in .claude/settings.json). When the file is DESIGN.md, it runs the
# DESIGN.md linter. On an error or a warning it exits 2: Claude Code then shows
# the findings to the agent, and the agent fixes them. Other files: exit 0.
set -uo pipefail

payload="$(cat)"
file="$(printf '%s' "$payload" | node -e '
let s = "";
process.stdin.on("data", (c) => (s += c)).on("end", () => {
	try {
		process.stdout.write(JSON.parse(s).tool_input?.file_path ?? "");
	} catch {}
});
')"

if [[ "$file" != *DESIGN.md ]]; then
	exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

if ! output="$(node scripts/lint-design.ts "$file" 2>&1)"; then
	{
		echo "DESIGN.md has lint errors or warnings. Fix them."
		echo "$output"
	} >&2
	exit 2
fi
