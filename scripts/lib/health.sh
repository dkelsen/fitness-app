#!/usr/bin/env bash
# Shared by the staging scripts (deploy-staging.sh and reset-staging-db.sh): wait
# until the staging app runs. application.deploy only puts the build in a queue, so
# the scripts check the app's /api/health until it answers as they expect.

# health_version URL: print the version that URL/api/health shows, or nothing. While
# a new container starts, the app can answer with an error page or not at all.
health_version() {
	curl --silent --max-time 10 "$1/api/health" | jq -r '.version // empty' 2>/dev/null || true
}

# poll COMMAND...: run COMMAND until it succeeds, every POLL_INTERVAL seconds and at
# most POLL_ATTEMPTS times (default 10 s and 120 times: 20 minutes, within the
# 30-minute timeout of the staging workflows). Return 1 if it never succeeds.
poll() {
	local i
	for ((i = 1; ; i++)); do
		"$@" && return 0
		((i >= ${POLL_ATTEMPTS:-120})) && return 1
		sleep "${POLL_INTERVAL:-10}"
	done
}
