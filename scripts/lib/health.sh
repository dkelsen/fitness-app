#!/usr/bin/env bash

health_version() {
	curl --silent --max-time 10 "$1/api/health" | jq -r '.version // empty' 2>/dev/null || true
}

poll() {
	local i
	for ((i = 1; ; i++)); do
		"$@" && return 0
		((i >= ${POLL_ATTEMPTS:-120})) && return 1
		sleep "${POLL_INTERVAL:-10}"
	done
}
