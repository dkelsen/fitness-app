#!/usr/bin/env bash
set -euo pipefail

# shellcheck source=lib/dokploy.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib/dokploy.sh"
# shellcheck source=lib/health.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib/health.sh"

log() { printf '%s\n' "$*" >&2; }
die() {
	log "reset failed, nothing was changed: $*"
	exit 1
}
fail() {
	log "reset failed: $*"
	exit 1
}

require_vars DOKPLOY_URL DOKPLOY_API_KEY DOKPLOY_STAGING_APPLICATION_ID

app_id=$DOKPLOY_STAGING_APPLICATION_ID
app=$(dokploy_get "application.one?applicationId=$app_id")
env_id=$(jq -r '.environmentId' <<<"$app")
jq -e --arg env "$env_id" --arg n "$STAGING_ENV" \
	'.environment.environmentId == $env and .environment.name == $n and .environment.isDefault != true' \
	<<<"$app" >/dev/null || die "the app $app_id is not in the staging environment"
postgres_id=$(dokploy_get project.all | jq -r --arg env "$env_id" --arg n "$STAGING_DB_SERVICE" \
	'first(.[].environments[] | select(.environmentId == $env) | .postgres[]? | select(.name == $n) | .postgresId) // empty')
[ -n "$postgres_id" ] || die "staging has no database $STAGING_DB_SERVICE. Run scripts/setup.sh first."

db=$(dokploy_get "postgres.one?postgresId=$postgres_id")
db_host=$(jq -r '.appName' <<<"$db")
app_host=$(jq -r '.env // ""' <<<"$app" | sed -n 's|^DATABASE_URL=postgresql://[^@]*@\([^:/]*\).*|\1|p' | head -n 1)
jq -e --arg env "$env_id" '.environmentId == $env' <<<"$db" >/dev/null && [ "$app_host" = "$db_host" ] ||
	die "the staging app does not use the staging database $STAGING_DB_SERVICE ($db_host)"

url=$(app_url "$app_id")
expected=$(health_version "$url")

newest_deploy() {
	dokploy_get "deployment.all?applicationId=$app_id" | jq -c 'first(.[]) // {}'
}
deploy_before=$(newest_deploy | jq -r '.deploymentId // empty')

log "Emptying the staging database $postgres_id. This takes a minute."
dokploy_post postgres.rebuild "$(jq -nc --arg id "$postgres_id" '{postgresId: $id}')" >/dev/null
log "Deploying the staging app $app_id again."
dokploy_post application.deploy "$(jq -nc --arg id "$app_id" '{applicationId: $id}')" >/dev/null

deploy_status=""
version=""
staging_ready() {
	local deploy
	deploy=$(newest_deploy)
	[ "$(jq -r '.deploymentId // empty' <<<"$deploy")" != "$deploy_before" ] || return 1
	deploy_status=$(jq -r '.status // empty' <<<"$deploy")
	case "$deploy_status" in
	done) ;;
	error | cancelled) fail "the deploy of the staging app failed ($deploy_status). See its deploy log in Dokploy." ;;
	*) return 1 ;;
	esac
	version=$(health_version "$url")
	[ -n "$version" ] && { [ -z "$expected" ] || [ "$version" = "$expected" ]; }
}

log "Waiting until $url/api/health answers${expected:+ with $expected}."
if ! poll staging_ready; then
	if [ "$deploy_status" != "done" ]; then
		fail "the deploy of the staging app did not finish in time. See its deploy log in Dokploy."
	elif [ -z "$version" ]; then
		fail "staging does not answer at $url/api/health. See the staging app in Dokploy."
	else
		fail "staging runs version $version, not $expected. Did its branch change?"
	fi
fi
log "Staging runs $version with an empty database."
