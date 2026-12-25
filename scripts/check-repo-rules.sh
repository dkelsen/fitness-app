#!/usr/bin/env bash
set -euo pipefail

status=0

skill=.agents/skills/material-behaviour
if words="$(grep -rnE 'FitAlly|App rule' "$skill")"; then
	echo "$skill is generic. Move these app rules and app words to DESIGN.md:" >&2
	echo "$words" >&2
	status=1
fi

if [[ -d patches ]] && [[ -n "$(find patches -type f -print -quit)" ]]; then
	echo "patches/ holds a dependency patch. Fix the problem with config or an upgrade, and open an upstream issue (CODING_STANDARDS.md)." >&2
	status=1
fi

if node -e '
const fs = require("node:fs");
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const workspace = fs.existsSync("pnpm-workspace.yaml") ? fs.readFileSync("pnpm-workspace.yaml", "utf8") : "";
process.exit(pkg.pnpm?.patchedDependencies || /^patchedDependencies:/m.test(workspace) ? 0 : 1);
'; then
	echo "pnpm patchedDependencies is set. Fix the problem with config or an upgrade, and open an upstream issue (CODING_STANDARDS.md)." >&2
	status=1
fi

exit "$status"
