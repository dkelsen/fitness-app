#!/usr/bin/env bash
# Reset the staging database: replace it with an empty one, then deploy staging again.
# The "Reset staging database" workflow runs it. It acts only on staging.
#
# Inputs (environment variables):
#   DOKPLOY_URL                     the URL of the Dokploy dashboard
#   DOKPLOY_API_KEY                 a Dokploy API key
#   DOKPLOY_STAGING_APPLICATION_ID  the ID of the staging app (set by scripts/setup.sh)
#
# How: Dokploy's postgres.rebuild removes the database service, deletes its volume
# (all the data) and deploys it again. The database keeps its ID, host, user and
# password, so the staging app's DATABASE_URL stays right and scripts/setup.sh has
# nothing to change afterwards. Then application.deploy starts the staging app again
# on the branch it had; the app applies the migrations to the empty database.
#
# Source: Dokploy v0.31.11, apps/dokploy/server/api/routers/postgres.ts (rebuild) and
# packages/server/src/utils/databases/rebuild.ts.
set -euo pipefail

DB_SERVICE=fitally-db
STAGING_ENV=staging

log() { printf '%s\n' "$*" >&2; }
die() {
	log "reset failed, nothing was changed: $*"
	exit 1
}

# dokploy_get PROCEDURE?QUERY: print the JSON response.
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

for name in DOKPLOY_URL DOKPLOY_API_KEY DOKPLOY_STAGING_APPLICATION_ID; do
	[ -n "${!name:-}" ] || die "$name is not set"
done

app_id=$DOKPLOY_STAGING_APPLICATION_ID
app=$(dokploy_get "application.one?applicationId=$app_id")
env_id=$(jq -r '.environmentId' <<<"$app")
# Production is the project's default environment. Dokploy does not let another
# environment have the name "production" (environment.create).
jq -e --arg env "$env_id" --arg n "$STAGING_ENV" \
	'.environment.environmentId == $env and .environment.name == $n and .environment.isDefault != true' \
	<<<"$app" >/dev/null || die "the app $app_id is not in the staging environment"
postgres_id=$(dokploy_get project.all | jq -r --arg env "$env_id" --arg n "$DB_SERVICE" \
	'first(.[].environments[] | select(.environmentId == $env) | .postgres[]? | select(.name == $n) | .postgresId) // empty')
[ -n "$postgres_id" ] || die "staging has no database $DB_SERVICE. Run scripts/setup.sh first."

# Empty only the database that the staging app really uses: its internal host is
# the database's appName (postgresql://<user>:<password>@<appName>:5432/<db>).
db=$(dokploy_get "postgres.one?postgresId=$postgres_id")
db_host=$(jq -r '.appName' <<<"$db")
app_host=$(jq -r '.env // ""' <<<"$app" | sed -n 's|^DATABASE_URL=postgresql://[^@]*@\([^:/]*\).*|\1|p' | head -n 1)
jq -e --arg env "$env_id" '.environmentId == $env' <<<"$db" >/dev/null && [ "$app_host" = "$db_host" ] ||
	die "the staging app does not use the staging database $DB_SERVICE ($db_host)"

log "Emptying the staging database $postgres_id. This takes a minute."
dokploy_post postgres.rebuild "$(jq -nc --arg id "$postgres_id" '{postgresId: $id}')" >/dev/null
log "Deploying the staging app $app_id again."
dokploy_post application.deploy "$(jq -nc --arg id "$app_id" '{applicationId: $id}')" >/dev/null
