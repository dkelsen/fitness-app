#!/usr/bin/env bash

# shellcheck source=names.sh
source "$(dirname "${BASH_SOURCE[0]}")/names.sh"

require_vars() {
	local name
	for name in "$@"; do
		[ -n "${!name:-}" ] || die "$name is not set"
	done
}

dokploy_get() {
	curl --fail-with-body --silent --show-error \
		--header @<(printf 'x-api-key: %s\n' "$DOKPLOY_API_KEY") \
		"${DOKPLOY_URL%/}/api/$1"
}

dokploy_post() {
	printf '%s' "$2" | curl --fail-with-body --silent --show-error \
		--request POST "${DOKPLOY_URL%/}/api/$1" \
		--header @<(printf 'x-api-key: %s\n' "$DOKPLOY_API_KEY") \
		--header 'content-type: application/json' \
		--data-binary @-
}

app_url() {
	local host
	host=$(dokploy_get "domain.byApplicationId?applicationId=$1" | jq -r 'first(.[].host) // empty')
	[ -n "$host" ] || die "the staging app $1 has no domain in Dokploy. Run scripts/setup.sh."
	printf 'https://%s' "$host"
}
