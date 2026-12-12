#!/usr/bin/env bash
# Reset the staging database: replace it with an empty one, then deploy staging again.
# The "Reset staging database" workflow runs it. It acts only on staging.
#
# Inputs (environment variables):
#   DOKPLOY_URL                     the URL of the Dokploy dashboard
#   DOKPLOY_API_KEY                 a Dokploy API key
#   DOKPLOY_STAGING_APPLICATION_ID  the ID of the staging app (set by scripts/setup.sh)
#   POLL_INTERVAL, POLL_ATTEMPTS    how often and how many times to check the deploy;
#                                   default 10 s, 120 times
#
# How: Dokploy's postgres.rebuild removes the database service, deletes its volume
# (all the data) and deploys it again. The database keeps its ID, host, user and
# password, so the staging app's DATABASE_URL stays right and scripts/setup.sh has
# nothing to change afterwards. Then application.deploy starts the staging app again
# on the branch it had; the app applies the migrations to the empty database.
#
# application.deploy only puts the build in a queue. So the script then waits until
# Dokploy has a new deploy of the app with the status "done", and staging's
# /api/health answers with the version that it showed before the reset. The version
# shows that the branch did not change. If staging did not answer before the reset,
# any version counts. The run fails if the deploy fails or this takes too long.
#
# Dokploy's deployment.all lists the deploys of an app, newest first, with a status
# running, done, error or cancelled (packages/server/src/services/deployment.ts and
# db/schema/deployment.ts). A deploy is listed only when its build starts.
#
# Source: Dokploy v0.31.11, apps/dokploy/server/api/routers/postgres.ts (rebuild) and
# packages/server/src/utils/databases/rebuild.ts.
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
# fail MESSAGE: stop after the reset changed staging.
fail() {
	log "reset failed: $*"
	exit 1
}

require_vars DOKPLOY_URL DOKPLOY_API_KEY DOKPLOY_STAGING_APPLICATION_ID

app_id=$DOKPLOY_STAGING_APPLICATION_ID
app=$(dokploy_get "application.one?applicationId=$app_id")
env_id=$(jq -r '.environmentId' <<<"$app")
# Production is the project's default environment. Dokploy does not let another
# environment have the name "production" (environment.create).
jq -e --arg env "$env_id" --arg n "$STAGING_ENV" \
	'.environment.environmentId == $env and .environment.name == $n and .environment.isDefault != true' \
	<<<"$app" >/dev/null || die "the app $app_id is not in the staging environment"
postgres_id=$(dokploy_get project.all | jq -r --arg env "$env_id" --arg n "$STAGING_DB_SERVICE" \
	'first(.[].environments[] | select(.environmentId == $env) | .postgres[]? | select(.name == $n) | .postgresId) // empty')
[ -n "$postgres_id" ] || die "staging has no database $STAGING_DB_SERVICE. Run scripts/setup.sh first."

# Empty only the database that the staging app really uses: its internal host is
# the database's appName (postgresql://<user>:<password>@<appName>:5432/<db>).
db=$(dokploy_get "postgres.one?postgresId=$postgres_id")
db_host=$(jq -r '.appName' <<<"$db")
app_host=$(jq -r '.env // ""' <<<"$app" | sed -n 's|^DATABASE_URL=postgresql://[^@]*@\([^:/]*\).*|\1|p' | head -n 1)
jq -e --arg env "$env_id" '.environmentId == $env' <<<"$db" >/dev/null && [ "$app_host" = "$db_host" ] ||
	die "the staging app does not use the staging database $STAGING_DB_SERVICE ($db_host)"

url=$(app_url "$app_id")
expected=$(health_version "$url")

# newest_deploy: print the newest deploy of the staging app in Dokploy, or {}.
newest_deploy() {
	dokploy_get "deployment.all?applicationId=$app_id" | jq -c 'first(.[]) // {}'
}
deploy_before=$(newest_deploy | jq -r '.deploymentId // empty')

log "Emptying the staging database $postgres_id. This takes a minute."
dokploy_post postgres.rebuild "$(jq -nc --arg id "$postgres_id" '{postgresId: $id}')" >/dev/null
log "Deploying the staging app $app_id again."
dokploy_post application.deploy "$(jq -nc --arg id "$app_id" '{applicationId: $id}')" >/dev/null

# staging_ready: true when the new deploy is done and staging answers with the
# version that it had before. Stop if the new deploy failed.
deploy_status=""
version=""
staging_ready() {
	local deploy
	deploy=$(newest_deploy)
	# Until the build starts, the newest deploy is the one from before the reset.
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
