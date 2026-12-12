#!/usr/bin/env bash
# Set up the production and staging deploys of FitAlly from your own computer. Run it once.
# It is safe to run again: it finds what exists and only adds what is missing.
#
#   scripts/setup.sh            do the setup
#   scripts/setup.sh --dry-run  print each action, call nothing, write nothing
#
# What it does, in this order:
#   1. Cloudflare: the R2 bucket (EU jurisdiction), its 30-day lifecycle rule,
#      and an R2 API token that can read and write only that bucket.
#   2. age: the backup key pair. Only the public key goes to the server.
#   3. Dokploy, production environment: the project, the Postgres database
#      `fitally-db`, the `fitally` app (GitHub source, branch main, Dockerfile,
#      domain, environment variables, auto-deploy off), the `fitally-backup`
#      service (same, with backup.Dockerfile and no domain) and its nightly schedule.
#   4. Dokploy, staging environment: its own Postgres database `fitally-staging-db`
#      and its own app `fitally-staging` at staging.<domain>, with the sign-in
#      settings of production and its own auth secret. No backup service. A new
#      staging app gets branch main; after that it keeps the branch that was
#      deployed to it last.
#      Then it deploys what it created or changed.
#   The names are in scripts/lib/names.sh.
#   5. Dokploy: it checks the staging API key. The staging workflows run the code of
#      any branch, so they get the key of a Dokploy user that can see only the
#      staging environment. Dokploy has no API to make a user's API key, so you
#      make that user and its key by hand (docs/deploy.md, "The staging API key").
#   6. GitHub: the Actions secrets of the deploy jobs, including the staging app ID
#      and the staging API key.
#
# The Google OAuth client has no public API. Make it by hand first (docs/deploy.md);
# the script asks for its client ID and secret.
#
# Inputs come from these environment variables. The script asks for each one
# that it needs and that is not set. It never prints a secret.
#   FITALLY_DOMAIN         the domain of the app, for example fitally.example.com
#   ALLOWED_EMAIL          the one Google account that can sign in
#   GOOGLE_CLIENT_ID       the client ID of the Google OAuth client
#   GOOGLE_CLIENT_SECRET   the client secret of the Google OAuth client
#   DOKPLOY_URL            the URL of the Dokploy dashboard
#   DOKPLOY_API_KEY        a Dokploy API key (Settings > Profile > API/CLI Keys)
#   DOKPLOY_STAGING_API_KEY  the API key of the staging-only Dokploy user. The
#                          script asks for it after it made the staging app.
#   DOKPLOY_GITHUB_ID      optional: the Dokploy GitHub provider to use, if there are several
#   CLOUDFLARE_ACCOUNT_ID  the Cloudflare account ID
#   CLOUDFLARE_API_TOKEN   a Cloudflare API token with "Workers R2 Storage: Edit"
#                          and "Account API Tokens: Edit" on that account
#   R2_BUCKET              default: fitally-backups
#   AGE_KEY_FILE           where to write the new private key; default: ~/fitally-backup.key
#   BACKUP_TIMEZONE        the time zone of the nightly schedule; default: this computer's
#   GITHUB_REPO            default: dkelsen/fitness-app
#   DOKPLOY_PROJECT        the Dokploy project name; default: fitally
#
# Sources for the APIs (checked against Dokploy v0.31.11, December 2026):
#   Dokploy HTTP API: https://docs.dokploy.com/docs/api (POST/GET /api/<router>.<procedure>,
#     header x-api-key, raw JSON responses). Input schemas: openapi.json in
#     https://github.com/Dokploy/dokploy, and the routers in apps/dokploy/server/api/routers/.
#     Procedures used: project.all, project.create (it also makes the "production"
#     environment), environment.create, postgres.create, postgres.one, postgres.deploy, application.create,
#     application.one, application.saveGithubProvider, application.saveBuildType,
#     application.saveEnvironment, application.update (autoDeploy), application.deploy,
#     domain.byApplicationId, domain.create, schedule.list, schedule.create, and
#     github.githubProviders. The internal URL of Postgres is
#     postgresql://<user>:<password>@<appName>:5432/<db>, as the dashboard shows it
#     (show-internal-postgres-credentials.tsx).
#   Cloudflare R2 buckets: https://developers.cloudflare.com/api/resources/r2/subresources/buckets/
#     (header cf-r2-jurisdiction: eu; lifecycle PUT replaces all rules, maxAge is in seconds).
#   R2 API tokens: https://developers.cloudflare.com/r2/api/tokens/ (Access Key ID = token id,
#     Secret Access Key = SHA-256 of the token value; bucket resource
#     com.cloudflare.edge.r2.bucket.<account>_<jurisdiction>_<bucket>) and
#     https://developers.cloudflare.com/fundamentals/api/how-to/create-via-api/
#     (POST /accounts/<account>/tokens, GET .../tokens/permission_groups).
set -euo pipefail

REPO_ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)

# shellcheck source=lib/names.sh
source "$REPO_ROOT/scripts/lib/names.sh"
DB_NAME=fitally
DB_USER=fitally
SCHEDULE_NAME="nightly backup"
SCHEDULE_CRON="0 3 * * *"
LIFECYCLE_RULE=expire-30d
LIFECYCLE_SECONDS=$((30 * 24 * 60 * 60))
R2_PERMISSION_GROUP="Workers R2 Storage Bucket Item Write"
CF_API=https://api.cloudflare.com/client/v4

DRY_RUN=0

usage() {
	sed -n '2,/^set -euo/p' "${BASH_SOURCE[0]}" | sed '$d' | sed 's/^# \{0,1\}//'
}

for arg in "$@"; do
	case "$arg" in
	--dry-run) DRY_RUN=1 ;;
	-h | --help)
		usage
		exit 0
		;;
	*)
		echo "setup: unknown option: $arg" >&2
		exit 2
		;;
	esac
done

log() { printf '%s\n' "$*" >&2; }
step() { printf '\n== %s\n' "$*" >&2; }
skip() { log "  ok: $*"; }
act() {
	if [ "$DRY_RUN" = 1 ]; then log "  [dry-run] would $*"; else log "  $*"; fi
}
die() {
	log "setup failed: $*"
	exit 1
}

# need NAME "question" [secret]: make sure that the variable NAME is set. Ask for it
# if it is not. In a dry run, use a placeholder and ask nothing.
need() {
	local name=$1 question=$2 secret=${3:-} value=""
	if [ -n "${!name:-}" ]; then return; fi
	if [ "$DRY_RUN" = 1 ]; then
		printf -v "$name" '%s' "<$name>"
		return
	fi
	[ -r /dev/tty ] || die "$name is not set, and there is no terminal to ask for it"
	if [ -n "$secret" ]; then
		read -r -s -p "$question: " value </dev/tty
		printf '\n' >&2
	else
		read -r -p "$question: " value </dev/tty
	fi
	[ -n "$value" ] || die "$name is empty"
	printf -v "$name" '%s' "$value"
}

require_tools() {
	local tool
	for tool in "$@"; do
		command -v "$tool" >/dev/null || die "$tool is not installed"
	done
}

# Print a JSON body with the secret values replaced, for the dry run. An env
# string shows only its variable names.
redact() {
	jq -c 'walk(if type == "object" then with_entries(
		if .key == "env" and (.value | type) == "string" then
			.value = (.value | split("\n") | map(select(. != "") | (split("=")[0] + "=***")) | join("\n"))
		elif (.key | test("password|secret|token|value"; "i")) and (.value | type) == "string" then .value = "***"
		else . end) else . end)'
}

# ---- Dokploy ---------------------------------------------------------------

# dokploy_get PROCEDURE?QUERY FAKE: print the JSON response. In a dry run, print FAKE.
dokploy_get() {
	local path=$1 fake=$2
	if [ "$DRY_RUN" = 1 ]; then
		printf '%s' "$fake"
		return
	fi
	curl --fail-with-body --silent --show-error \
		--header @<(printf 'x-api-key: %s\n' "$DOKPLOY_API_KEY") \
		"${DOKPLOY_URL%/}/api/$path"
}

# dokploy_post PROCEDURE JSON FAKE: print the JSON response. In a dry run, print
# the call with the secrets hidden, then print FAKE.
dokploy_post() {
	local path=$1 body=$2 fake=${3:-null}
	if [ "$DRY_RUN" = 1 ]; then
		log "  [dry-run] POST /api/$path $(printf '%s' "$body" | redact)"
		printf '%s' "$fake"
		return
	fi
	printf '%s' "$body" | curl --fail-with-body --silent --show-error \
		--request POST "${DOKPLOY_URL%/}/api/$path" \
		--header @<(printf 'x-api-key: %s\n' "$DOKPLOY_API_KEY") \
		--header 'content-type: application/json' \
		--data-binary @-
}

# env_get KEY ENV: print the value of KEY in an env string (KEY=value lines).
env_get() {
	printf '%s\n' "$2" | sed -n "s/^$1=//p" | head -n 1
}

# ---- Cloudflare ------------------------------------------------------------

# cf METHOD PATH [JSON]: call the Cloudflare API with the EU jurisdiction header.
# Print the body. Fail if Cloudflare reports an error, except a 404 on GET.
cf() {
	local method=$1 path=$2 body=${3:-} out status
	out=$(mktemp)
	status=$(printf '%s' "$body" | curl --silent --show-error \
		--request "$method" "$CF_API$path" \
		--header @<(printf 'Authorization: Bearer %s\n' "$CLOUDFLARE_API_TOKEN") \
		--header 'cf-r2-jurisdiction: eu' \
		--header 'content-type: application/json' \
		${body:+--data-binary @-} \
		--output "$out" --write-out '%{http_code}')
	if [ "$method" = GET ] && [ "$status" = 404 ]; then
		rm -f "$out"
		return 4
	fi
	if [ "${status:0:1}" != 2 ] || [ "$(jq -r '.success' "$out")" != true ]; then
		log "Cloudflare $method $path failed with HTTP $status:"
		jq -c '.errors' "$out" >&2 || true
		rm -f "$out"
		return 1
	fi
	cat "$out"
	rm -f "$out"
}

setup_bucket() {
	step "Cloudflare R2 bucket $R2_BUCKET (EU)"
	local bucket_path="/accounts/$CLOUDFLARE_ACCOUNT_ID/r2/buckets"
	if [ "$DRY_RUN" = 1 ]; then
		act "create the bucket: POST $bucket_path {\"name\":\"$R2_BUCKET\"} with cf-r2-jurisdiction: eu"
		act "add the lifecycle rule $LIFECYCLE_RULE: PUT $bucket_path/$R2_BUCKET/lifecycle (delete after 30 days)"
		return
	fi
	local rc=0
	cf GET "$bucket_path/$R2_BUCKET" >/dev/null || rc=$?
	if [ "$rc" = 0 ]; then
		skip "the bucket exists"
	elif [ "$rc" = 4 ]; then
		act "create the bucket"
		cf POST "$bucket_path" "$(jq -nc --arg n "$R2_BUCKET" '{name: $n}')" >/dev/null
	else
		exit 1
	fi

	local rules
	rc=0
	rules=$(cf GET "$bucket_path/$R2_BUCKET/lifecycle") || rc=$?
	case "$rc" in
	0) rules=$(jq -c '.result.rules // []' <<<"$rules") ;;
	4) rules='[]' ;;
	*) exit 1 ;;
	esac
	if jq -e --arg id "$LIFECYCLE_RULE" 'any(.[]; .id == $id)' <<<"$rules" >/dev/null; then
		skip "the lifecycle rule $LIFECYCLE_RULE exists"
	else
		act "add the lifecycle rule $LIFECYCLE_RULE"
		# The PUT replaces all rules, so keep the rules that are there.
		cf PUT "$bucket_path/$R2_BUCKET/lifecycle" "$(jq -c --arg id "$LIFECYCLE_RULE" --argjson age "$LIFECYCLE_SECONDS" \
			'{rules: (. + [{id: $id, enabled: true, conditions: {prefix: ""},
				deleteObjectsTransition: {condition: {type: "Age", maxAge: $age}}}])}' <<<"$rules")" >/dev/null
	fi
}

# Make an R2 API token for the bucket only. Set R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY.
make_r2_token() {
	if [ "$DRY_RUN" = 1 ]; then
		act "create an R2 API token for the bucket only: POST /accounts/$CLOUDFLARE_ACCOUNT_ID/tokens (\"$R2_PERMISSION_GROUP\" on ${CLOUDFLARE_ACCOUNT_ID}_eu_$R2_BUCKET)"
		R2_ACCESS_KEY_ID="<token id>"
		R2_SECRET_ACCESS_KEY="<sha256 of token value>"
		return
	fi
	local group body response value
	group=$(cf GET "/accounts/$CLOUDFLARE_ACCOUNT_ID/tokens/permission_groups" |
		jq -c --arg n "$R2_PERMISSION_GROUP" 'first(.result[] | select(.name == $n) | {id, name})')
	[ -n "$group" ] || die "Cloudflare has no permission group named \"$R2_PERMISSION_GROUP\""
	body=$(jq -nc --arg name "fitally-backup $(date -u +%Y-%m-%d)" --argjson group "$group" \
		--arg resource "com.cloudflare.edge.r2.bucket.${CLOUDFLARE_ACCOUNT_ID}_eu_$R2_BUCKET" \
		'{name: $name, policies: [{effect: "allow", resources: {($resource): "*"}, permission_groups: [$group]}]}')
	act "create an R2 API token for the bucket only"
	response=$(cf POST "/accounts/$CLOUDFLARE_ACCOUNT_ID/tokens" "$body")
	R2_ACCESS_KEY_ID=$(jq -r '.result.id' <<<"$response")
	value=$(jq -r '.result.value' <<<"$response")
	R2_SECRET_ACCESS_KEY=$(printf '%s' "$value" | openssl dgst -sha256 -r | cut -d' ' -f1)
}

# ---- age -------------------------------------------------------------------

# Set AGE_RECIPIENT to the public key. Make the key pair if there is none.
make_age_key() {
	if [ -n "${AGE_RECIPIENT:-}" ]; then
		skip "using AGE_RECIPIENT from the environment"
		return
	fi
	local key_file=${AGE_KEY_FILE:-$HOME/fitally-backup.key} dir
	if ! dir=$(cd "$(dirname "$key_file")" 2>/dev/null && pwd); then
		dir=$(dirname "$key_file")
	fi
	case "$dir/" in
	"$REPO_ROOT"/*) die "AGE_KEY_FILE ($key_file) is in the repository. Choose a path outside it." ;;
	esac
	if [ "$DRY_RUN" = 1 ]; then
		act "make the age key pair with age-keygen in $key_file, if that file does not exist"
		AGE_RECIPIENT="<age1 public key>"
		return
	fi
	require_tools age-keygen
	if [ -e "$key_file" ]; then
		skip "using the private key in $key_file"
	else
		act "make the age key pair in $key_file"
		(umask 077 && age-keygen -o "$key_file" 2>/dev/null)
		cat >&2 <<-EOF

			  IMPORTANT: $key_file is the private key of the backups.
			  1. Put it in your password manager now.
			  2. Keep one offline copy, for example on a USB drive in a safe place.
			  3. Then delete $key_file from this computer.
			  Never put it on the server, in Dokploy, or in the repository.
			  If you lose it, nobody can restore the backups.

		EOF
	fi
	AGE_RECIPIENT=$(age-keygen -y "$key_file")
}

# ---- Dokploy services ------------------------------------------------------

# Find or make the project. Set PROJECT_ID, PROJECT_JSON, and PRODUCTION_ENV_ID to
# the ID of the production environment.
setup_project() {
	step "Dokploy project $DOKPLOY_PROJECT"
	local projects project created
	projects=$(dokploy_get project.all '[]')
	project=$(jq -c --arg n "$DOKPLOY_PROJECT" 'first(.[] | select(.name == $n)) // empty' <<<"$projects")
	if [ -n "$project" ]; then
		skip "the project exists"
		PROJECT_ID=$(jq -r '.projectId' <<<"$project")
		PRODUCTION_ENV_ID=$(jq -r 'first(.environments[] | select(.isDefault or .name == "production")) | .environmentId' <<<"$project")
		[ -n "$PRODUCTION_ENV_ID" ] && [ "$PRODUCTION_ENV_ID" != null ] || die "the project has no production environment"
	else
		act "create the project"
		created=$(dokploy_post project.create "$(jq -nc --arg n "$DOKPLOY_PROJECT" '{name: $n}')" \
			'{"projectId":"<projectId>","environment":{"environmentId":"<environmentId>"}}')
		PROJECT_ID=$(jq -r '.projectId' <<<"$created")
		PRODUCTION_ENV_ID=$(jq -r '.environment.environmentId' <<<"$created")
		project='{"environments":[]}'
	fi
	PROJECT_JSON=$project
}

# Find or make the staging environment of the project. Set STAGING_ENV_ID.
setup_staging_environment() {
	step "Dokploy environment $STAGING_ENV"
	local id
	id=$(jq -r --arg n "$STAGING_ENV" 'first(.environments[] | select(.name == $n) | .environmentId) // empty' <<<"$PROJECT_JSON")
	if [ -n "$id" ]; then
		skip "the environment exists"
	else
		act "create the environment"
		id=$(dokploy_post environment.create "$(jq -nc --arg n "$STAGING_ENV" --arg p "$PROJECT_ID" '{name: $n, projectId: $p}')" \
			'{"environmentId":"<staging environmentId>"}' | jq -r '.environmentId')
	fi
	STAGING_ENV_ID=$id
}

# service_id ENV_ID KIND ID_KEY NAME: print the ID of the service NAME of KIND (a
# key of the environments in project.all) in the environment ENV_ID.
service_id() {
	jq -r --arg env "$1" --arg kind "$2" --arg key "$3" --arg n "$4" \
		'first(.environments[] | select(.environmentId == $env) | .[$kind][]? | select(.name == $n) | .[$key]) // empty' \
		<<<"$PROJECT_JSON"
}

# setup_postgres ENV_ID ENV_NAME NAME: find or make the database NAME in the
# environment ENV_ID. Print its internal URL (for DATABASE_URL).
setup_postgres() {
	local env_id=$1 env_name=$2 name=$3 id db
	step "Dokploy Postgres $name ($env_name)"
	id=$(service_id "$env_id" postgres postgresId "$name")
	if [ -n "$id" ]; then
		skip "the database exists"
	else
		act "create the database (Postgres 18, database $DB_NAME, user $DB_USER, new random password)"
		local body
		body=$(jq -nc --arg n "$name" --arg db "$DB_NAME" --arg u "$DB_USER" \
			--arg p "$(openssl rand -hex 32)" --arg env "$env_id" \
			'{name: $n, appName: $n, databaseName: $db, databaseUser: $u, databasePassword: $p,
			  dockerImage: "postgres:18", environmentId: $env}')
		id=$(dokploy_post postgres.create "$body" "{\"postgresId\":\"<$env_name postgresId>\"}" | jq -r '.postgresId')
		act "deploy the database"
		dokploy_post postgres.deploy "$(jq -nc --arg id "$id" '{postgresId: $id}')" >/dev/null
	fi
	db=$(dokploy_get "postgres.one?postgresId=$id" \
		'{"databaseUser":"fitally","databasePassword":"<password>","appName":"<db host>","databaseName":"fitally"}')
	jq -r '"postgresql://\(.databaseUser):\(.databasePassword)@\(.appName):5432/\(.databaseName)"' <<<"$db"
}

# setup_app ENV_ID ENV_NAME NAME DOCKERFILE [any-branch]: find or make the application
# NAME in the environment ENV_ID, with GitHub source, a Dockerfile build and
# auto-deploy off. Set APP_ID, APP_JSON and APP_CHANGED.
# A new application gets branch main. With any-branch, an application keeps the branch
# that it has; without it, the branch is set back to main.
setup_app() {
	local env_id=$1 env_name=$2 name=$3 dockerfile=$4 branch_rule='.branch == "main"' owner=${GITHUB_REPO%%/*} repo=${GITHUB_REPO#*/}
	[ "${5:-}" = any-branch ] && branch_rule='(.branch // "") != ""'
	step "Dokploy application $name ($env_name)"
	APP_CHANGED=0
	APP_ID=$(service_id "$env_id" applications applicationId "$name")
	if [ -n "$APP_ID" ]; then
		skip "the application exists"
		APP_JSON=$(dokploy_get "application.one?applicationId=$APP_ID" '{}')
	else
		act "create the application"
		APP_ID=$(dokploy_post application.create \
			"$(jq -nc --arg n "$name" --arg env "$env_id" '{name: $n, appName: $n, environmentId: $env}')" \
			"{\"applicationId\":\"<$name ($env_name) applicationId>\"}" | jq -r '.applicationId')
		APP_JSON='{}'
		APP_CHANGED=1
	fi

	if jq -e --arg o "$owner" --arg r "$repo" \
		".sourceType == \"github\" and .owner == \$o and .repository == \$r and $branch_rule and .githubId != null" \
		<<<"$APP_JSON" >/dev/null; then
		skip "the source is $GITHUB_REPO, branch $(jq -r .branch <<<"$APP_JSON")"
	else
		act "set the source to $GITHUB_REPO, branch main"
		dokploy_post application.saveGithubProvider "$(jq -nc --arg id "$APP_ID" --arg o "$owner" --arg r "$repo" --arg g "$GITHUB_PROVIDER_ID" \
			'{applicationId: $id, owner: $o, repository: $r, branch: "main", buildPath: "/", githubId: $g,
			  triggerType: "push", enableSubmodules: false, watchPaths: []}')" >/dev/null
		APP_CHANGED=1
	fi

	if jq -e --arg f "$dockerfile" '.buildType == "dockerfile" and .dockerfile == $f' <<<"$APP_JSON" >/dev/null; then
		skip "the build type is Dockerfile ($dockerfile)"
	else
		act "set the build type to Dockerfile ($dockerfile)"
		dokploy_post application.saveBuildType "$(jq -nc --arg id "$APP_ID" --arg f "$dockerfile" \
			'{applicationId: $id, buildType: "dockerfile", dockerfile: $f, dockerContextPath: "",
			  dockerBuildStage: "", herokuVersion: null, railpackVersion: null}')" >/dev/null
		APP_CHANGED=1
	fi

	if jq -e '.autoDeploy == false' <<<"$APP_JSON" >/dev/null; then
		skip "auto-deploy is off"
	else
		act "turn off auto-deploy"
		dokploy_post application.update "$(jq -nc --arg id "$APP_ID" '{applicationId: $id, autoDeploy: false}')" >/dev/null
	fi
}

# save_env NAME=VALUE...: add the variables that the application does not have
# yet. Keep the variables that it has, so a second run changes nothing.
save_env() {
	local env added="" pair key
	env=$(jq -r '.env // ""' <<<"$APP_JSON")
	for pair in "$@"; do
		key=${pair%%=*}
		if [ -z "$(env_get "$key" "$env")" ]; then
			env=$(printf '%s\n%s' "$env" "$pair" | sed '/^$/d')
			added="$added $key"
		fi
	done
	if [ -z "$added" ]; then
		skip "the environment variables are set"
		return
	fi
	act "add the environment variables:$added"
	dokploy_post application.saveEnvironment "$(jq -nc --arg id "$APP_ID" --arg env "$env" --argjson app "$APP_JSON" \
		'{applicationId: $id, env: $env, buildArgs: ($app.buildArgs // null),
		  buildSecrets: ($app.buildSecrets // null), createEnvFile: ($app.createEnvFile // false)}')" >/dev/null
	APP_JSON=$(jq -c --arg env "$env" '.env = $env' <<<"$APP_JSON")
	APP_CHANGED=1
}

# add_domain HOST: give the current application the domain HOST, if it does not have it.
add_domain() {
	local host=$1 domains
	domains=$(dokploy_get "domain.byApplicationId?applicationId=$APP_ID" '[]')
	if jq -e --arg h "$host" 'any(.[]; .host == $h)' <<<"$domains" >/dev/null; then
		skip "the domain $host exists"
	else
		act "add the domain $host (port 3000, HTTPS with Let's Encrypt)"
		dokploy_post domain.create "$(jq -nc --arg id "$APP_ID" --arg h "$host" \
			'{applicationId: $id, host: $h, path: "/", port: 3000, https: true,
			  certificateType: "letsencrypt", domainType: "application"}')" >/dev/null
	fi
}

# has_env KEY: true if the current application already has KEY.
has_env() {
	[ -n "$(env_get "$1" "$(jq -r '.env // ""' <<<"$APP_JSON")")" ]
}

deploy_if_changed() {
	if [ "$APP_CHANGED" = 1 ]; then
		act "deploy the application"
		dokploy_post application.deploy "$(jq -nc --arg id "$APP_ID" '{applicationId: $id}')" >/dev/null
	fi
}

# setup_main_app DATABASE_URL: the production app. Set MAIN_APP_ID, and MAIN_APP_ENV
# to its environment variables.
setup_main_app() {
	local database_url=$1
	setup_app "$PRODUCTION_ENV_ID" production "$APP_NAME" Dockerfile
	MAIN_APP_ID=$APP_ID
	add_domain "$FITALLY_DOMAIN"

	local vars=("ORIGIN=https://$FITALLY_DOMAIN" "DATABASE_URL=$database_url")
	if ! has_env ALLOWED_EMAIL; then
		need ALLOWED_EMAIL "The email of the Google account that can sign in"
		vars+=("ALLOWED_EMAIL=$ALLOWED_EMAIL")
	fi
	if ! has_env GOOGLE_CLIENT_ID || ! has_env GOOGLE_CLIENT_SECRET; then
		need GOOGLE_CLIENT_ID "Google OAuth client ID"
		need GOOGLE_CLIENT_SECRET "Google OAuth client secret" secret
		vars+=("GOOGLE_CLIENT_ID=$GOOGLE_CLIENT_ID" "GOOGLE_CLIENT_SECRET=$GOOGLE_CLIENT_SECRET")
	fi
	has_env BETTER_AUTH_SECRET || vars+=("BETTER_AUTH_SECRET=$(openssl rand -base64 32)")
	save_env "${vars[@]}"
	MAIN_APP_ENV=$(jq -r '.env // ""' <<<"$APP_JSON")
	deploy_if_changed
}

# setup_staging_app DATABASE_URL PRODUCTION_ENV: the staging copy of the app. It has
# its own database, domain and auth secret, and the sign-in settings of production
# (from PRODUCTION_ENV, the environment variables of the production app). It keeps
# the branch that was deployed to it last. Set STAGING_APP_ID.
setup_staging_app() {
	local database_url=$1 production_env=$2
	setup_app "$STAGING_ENV_ID" "$STAGING_ENV" "$STAGING_APP_NAME" Dockerfile any-branch
	STAGING_APP_ID=$APP_ID
	add_domain "$STAGING_DOMAIN"

	local vars=("ORIGIN=https://$STAGING_DOMAIN" "DATABASE_URL=$database_url") key
	for key in ALLOWED_EMAIL GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET; do
		vars+=("$key=$(env_get "$key" "$production_env")")
	done
	has_env BETTER_AUTH_SECRET || vars+=("BETTER_AUTH_SECRET=$(openssl rand -base64 32)")
	save_env "${vars[@]}"
	deploy_if_changed
}

# setup_backup_service DATABASE_URL: the backup service of production and its schedule.
setup_backup_service() {
	local database_url=$1
	setup_app "$PRODUCTION_ENV_ID" production "$BACKUP_SERVICE" backup.Dockerfile
	local vars=("DATABASE_URL=$database_url" "R2_ACCOUNT_ID=$CLOUDFLARE_ACCOUNT_ID" "R2_BUCKET=$R2_BUCKET")
	if has_env AGE_RECIPIENT; then
		skip "the backup service has its age public key"
	else
		make_age_key
		vars+=("AGE_RECIPIENT=$AGE_RECIPIENT")
	fi
	# A token secret is shown only once, so make a new token only if the service has none.
	if has_env R2_ACCESS_KEY_ID && has_env R2_SECRET_ACCESS_KEY; then
		skip "the backup service has its R2 API token"
	else
		make_r2_token
		vars+=("R2_ACCESS_KEY_ID=$R2_ACCESS_KEY_ID" "R2_SECRET_ACCESS_KEY=$R2_SECRET_ACCESS_KEY")
	fi
	save_env "${vars[@]}"
	deploy_if_changed

	step "Dokploy schedule \"$SCHEDULE_NAME\""
	local schedules
	schedules=$(dokploy_get "schedule.list?id=$APP_ID&scheduleType=application" '[]')
	if jq -e --arg n "$SCHEDULE_NAME" 'any(.[]; .name == $n)' <<<"$schedules" >/dev/null; then
		skip "the schedule exists"
	else
		act "add the schedule: bash command \"backup\" at \"$SCHEDULE_CRON\" in $BACKUP_TIMEZONE"
		dokploy_post schedule.create "$(jq -nc --arg id "$APP_ID" --arg n "$SCHEDULE_NAME" --arg c "$SCHEDULE_CRON" --arg tz "$BACKUP_TIMEZONE" \
			'{name: $n, cronExpression: $c, shellType: "bash", command: "backup", scheduleType: "application",
			  applicationId: $id, enabled: true, timezone: $tz}')" >/dev/null
	fi
}

# The staging workflows run the code of any branch with this key. Check that it
# sees the staging app and database, and nothing outside the staging environment.
# A Dokploy member sees only the environments and services that it was given
# (project.all filters them), and an admin sees all.
setup_staging_key() {
	step "Dokploy API key for staging"
	if [ -z "${DOKPLOY_STAGING_API_KEY:-}" ] && [ "$DRY_RUN" = 0 ]; then
		log "  Make the staging-only Dokploy user and its API key now: docs/deploy.md,"
		log "  \"The staging API key\". It needs the app $STAGING_APP_NAME and the database $STAGING_DB_SERVICE."
	fi
	need DOKPLOY_STAGING_API_KEY "API key of the staging-only Dokploy user" secret
	if [ "$DRY_RUN" = 1 ]; then
		act "check that the staging API key sees the environment $STAGING_ENV and nothing else"
		return
	fi
	[ "$DOKPLOY_STAGING_API_KEY" != "$DOKPLOY_API_KEY" ] ||
		die "the staging API key is the full API key. Make a key of the staging-only user (docs/deploy.md)."
	local seen
	seen=$(DOKPLOY_API_KEY=$DOKPLOY_STAGING_API_KEY dokploy_get project.all '[]')
	jq -e --arg env "$STAGING_ENV_ID" --arg app "$STAGING_APP_ID" --arg db "$STAGING_DB_SERVICE" '
		[.[].environments[]] as $envs
		| ($envs | length) > 0 and all($envs[]; .environmentId == $env)
		  and any($envs[].applications[]?; .applicationId == $app)
		  and any($envs[].postgres[]?; .name == $db)' <<<"$seen" >/dev/null ||
		die "the staging API key must see the app $STAGING_APP_NAME and the database $STAGING_DB_SERVICE, and no other environment. Check its user in Dokploy (docs/deploy.md, \"The staging API key\")."
	skip "the staging API key sees only the environment $STAGING_ENV"
}

find_github_provider() {
	if [ -n "${DOKPLOY_GITHUB_ID:-}" ]; then
		GITHUB_PROVIDER_ID=$DOKPLOY_GITHUB_ID
		return
	fi
	local providers count
	providers=$(dokploy_get github.githubProviders '[{"githubId":"<githubId>"}]')
	count=$(jq 'length' <<<"$providers")
	[ "$count" -gt 0 ] || die "Dokploy has no GitHub provider. Connect GitHub in Dokploy first (Settings > Git)."
	[ "$count" = 1 ] || die "Dokploy has $count GitHub providers. Set DOKPLOY_GITHUB_ID to the one to use."
	GITHUB_PROVIDER_ID=$(jq -r '.[0].githubId' <<<"$providers")
}

# ---- GitHub ----------------------------------------------------------------

setup_github_secrets() {
	step "GitHub Actions secrets of $GITHUB_REPO"
	local name
	# Setting a secret again with the same value changes nothing, so always set them.
	# Then a new API key or application ID reaches GitHub too.
	for name in DOKPLOY_URL DOKPLOY_API_KEY DOKPLOY_APPLICATION_ID DOKPLOY_STAGING_APPLICATION_ID DOKPLOY_STAGING_API_KEY; do
		act "set the secret $name"
		if [ "$DRY_RUN" = 0 ]; then
			case "$name" in
			DOKPLOY_URL) printf '%s' "${DOKPLOY_URL%/}" ;;
			DOKPLOY_API_KEY) printf '%s' "$DOKPLOY_API_KEY" ;;
			DOKPLOY_APPLICATION_ID) printf '%s' "$MAIN_APP_ID" ;;
			DOKPLOY_STAGING_APPLICATION_ID) printf '%s' "$STAGING_APP_ID" ;;
			DOKPLOY_STAGING_API_KEY) printf '%s' "$DOKPLOY_STAGING_API_KEY" ;;
			esac | gh secret set "$name" --repo "$GITHUB_REPO"
		fi
	done
}

# ---- main ------------------------------------------------------------------

main() {
	[ "$DRY_RUN" = 1 ] && log "Dry run: nothing is called and nothing is written."
	R2_BUCKET=${R2_BUCKET:-fitally-backups}
	GITHUB_REPO=${GITHUB_REPO:-dkelsen/fitness-app}
	DOKPLOY_PROJECT=${DOKPLOY_PROJECT:-fitally}
	if [ -z "${BACKUP_TIMEZONE:-}" ]; then
		BACKUP_TIMEZONE=$(readlink /etc/localtime 2>/dev/null | sed 's|.*zoneinfo/||')
		BACKUP_TIMEZONE=${BACKUP_TIMEZONE:-UTC}
	fi

	if [ "$DRY_RUN" = 0 ]; then
		require_tools curl jq openssl gh
		gh auth status >/dev/null 2>&1 || die "gh is not logged in. Run: gh auth login"
	else
		require_tools jq
	fi

	need FITALLY_DOMAIN "The domain of the app, for example fitally.example.com"
	FITALLY_DOMAIN=${FITALLY_DOMAIN#https://}
	FITALLY_DOMAIN=${FITALLY_DOMAIN%/}
	STAGING_DOMAIN=$STAGING_ENV.$FITALLY_DOMAIN
	cat >&2 <<-EOF
		The Google OAuth client must have these values (docs/deploy.md, step 2):
		  Authorized JavaScript origins: https://$FITALLY_DOMAIN
		                                 https://$STAGING_DOMAIN
		  Authorized redirect URIs:      https://$FITALLY_DOMAIN/api/auth/callback/google
		                                 https://$STAGING_DOMAIN/api/auth/callback/google
	EOF

	need DOKPLOY_URL "The URL of the Dokploy dashboard, for example https://dokploy.example.com"
	need DOKPLOY_API_KEY "Dokploy API key" secret
	need CLOUDFLARE_ACCOUNT_ID "Cloudflare account ID"
	need CLOUDFLARE_API_TOKEN "Cloudflare API token" secret

	setup_bucket
	find_github_provider
	local production_db staging_db
	setup_project
	production_db=$(setup_postgres "$PRODUCTION_ENV_ID" production "$DB_SERVICE")
	setup_main_app "$production_db"
	setup_backup_service "$production_db"
	# Staging comes after production, so it can copy production's sign-in settings.
	setup_staging_environment
	staging_db=$(setup_postgres "$STAGING_ENV_ID" "$STAGING_ENV" "$STAGING_DB_SERVICE")
	setup_staging_app "$staging_db" "$MAIN_APP_ENV"
	setup_staging_key
	setup_github_secrets

	cat >&2 <<-EOF

		Done. Next steps (docs/deploy.md):
		  - In Dokploy, open $BACKUP_SERVICE > Schedules and run "$SCHEDULE_NAME" once. The last
		    line of its log must be: uploaded postgres/fitally-<date and time>.dump.age
		  - Open https://$FITALLY_DOMAIN/api/health when the first deploy is done.
		  - Open https://$STAGING_DOMAIN/api/health when the first staging deploy is done.
	EOF
}

main
