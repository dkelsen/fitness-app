#!/usr/bin/env bash
# Shared by setup.sh and the staging scripts (deploy-staging.sh and
# reset-staging-db.sh): the Dokploy names, the check of the inputs, and the calls to
# the Dokploy API. setup.sh adds its dry run around the calls.
# The script that sources this file must define die MESSAGE.
#
# The staging workflows run these scripts from the branch that they deploy, with the
# one Dokploy API key. The checks in these scripts guard against mistakes, not against
# a branch that changes them (docs/deploy.md, "What a branch can reach").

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
		--header @<(printf 'x-api-key: %s\n' "$DOKPLOY_API_KEY") \
		"${DOKPLOY_URL%/}/api/$1"
}

# dokploy_post PROCEDURE JSON: print the JSON response.
dokploy_post() {
	printf '%s' "$2" | curl --fail-with-body --silent --show-error \
		--request POST "${DOKPLOY_URL%/}/api/$1" \
		--header @<(printf 'x-api-key: %s\n' "$DOKPLOY_API_KEY") \
		--header 'content-type: application/json' \
		--data-binary @-
}

# app_url APP_ID: print https://<domain> of the application APP_ID. Stop if it has none.
app_url() {
	local host
	host=$(dokploy_get "domain.byApplicationId?applicationId=$1" | jq -r 'first(.[].host) // empty')
	[ -n "$host" ] || die "the staging app $1 has no domain in Dokploy. Run scripts/setup.sh."
	printf 'https://%s' "$host"
}
