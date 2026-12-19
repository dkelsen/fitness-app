#!/usr/bin/env bash
set -uo pipefail

payload="$(cat)"
file="$(printf '%s' "$payload" | node -e '
let s = "";
process.stdin.on("data", (c) => (s += c)).on("end", () => {
	const parseOrNull = (text) => {
		try {
			return JSON.parse(text);
		} catch {
			return null;
		}
	};
	process.stdout.write(parseOrNull(s)?.tool_input?.file_path ?? "");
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
