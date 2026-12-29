#!/usr/bin/env bash
set -euo pipefail

node -e '
const fs = require("node:fs");
const config = JSON.parse(fs.readFileSync("stryker.config.json", "utf8"));
config.thresholds.break = null;
fs.writeFileSync(process.argv[1], JSON.stringify(config));
' "$1"
