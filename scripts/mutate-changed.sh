#!/usr/bin/env bash
set -euo pipefail

files="$(scripts/ci-mutate-files.sh "${1:-origin/main...HEAD}")"
if [[ -z $files ]]; then
	echo "No changed line to mutate. Skipping Stryker."
	exit 0
fi
echo "Lines to mutate: $files"

config="$(mktemp -d)/stryker.config.json"
node -e '
const fs = require("node:fs");
const config = JSON.parse(fs.readFileSync("stryker.config.json", "utf8"));
config.thresholds.break = null;
fs.writeFileSync(process.argv[1], JSON.stringify(config));
' "$config"
exec pnpm exec stryker run "$config" --mutate "$files"
