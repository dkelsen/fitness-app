#!/usr/bin/env bash
# Shared by the staging scripts (deploy-staging.sh and reset-staging-db.sh): the
# Dokploy names, the check of the inputs, and the calls to the Dokploy API.
# The script that sources this file must define die MESSAGE.
#
# The calls use DOKPLOY_STAGING_API_KEY: the key of a Dokploy user that can see only
# the staging environment (docs/deploy.md, "The staging API key"). Never the full
# DOKPLOY_API_KEY: these scripts run the code of any branch.

# shellcheck source=names.sh
source "$(dirname "${BASH_SOURCE[0]}")/names.sh"

# require_vars NAME...: stop with "NAME is not set" if a variable is not set or empty.
require_vars() {
	local name
	for name in "$@"; do
		[ -n "${!name:-}" ] || die "$name is not set"
	done
}

# dokploy_get PROCEDURE?QUERY: print the JSON response. The API key goes in a
# header file, never on the command line.
dokploy_get() {
	curl --fail-with-body --silent --show-error \
		--header @<(printf 'x-api-key: %s\n' "$DOKPLOY_STAGING_API_KEY") \
		"${DOKPLOY_URL%/}/api/$1"
}

# dokploy_post PROCEDURE JSON: print the JSON response.
dokploy_post() {
	printf '%s' "$2" | curl --fail-with-body --silent --show-error \
		--request POST "${DOKPLOY_URL%/}/api/$1" \
		--header @<(printf 'x-api-key: %s\n' "$DOKPLOY_STAGING_API_KEY") \
		--header 'content-type: application/json' \
		--data-binary @-
}
