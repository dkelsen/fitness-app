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
#      settings of production and its own auth secret. No backup service. Dokploy
#      deploys each push to branch `staging`; the script makes that branch from main.
#      Then it deploys what it created or changed.
#   5. GitHub: the environment `dokploy`, which only branch main can use, with the
#      deploy secrets. It deletes old repository-level copies. It sets STAGING_URL.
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
#   GitHub: https://docs.github.com/en/rest/deployments (environments, branch-policies)
set -euo pipefail

REPO_ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)

# shellcheck source=lib/dokploy.sh
source "$REPO_ROOT/scripts/lib/dokploy.sh"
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

redact() {
	jq -c 'walk(if type == "object" then with_entries(
		if .key == "env" and (.value | type) == "string" then
			.value = (.value | split("\n") | map(select(. != "") | (split("=")[0] + "=***")) | join("\n"))
		elif (.key | test("password|secret|token|value"; "i")) and (.value | type) == "string" then .value = "***"
		else . end) else . end)'
}

get_or_fake() {
	local path=$1 fake=$2
	if [ "$DRY_RUN" = 1 ]; then
		printf '%s' "$fake"
		return
	fi
	dokploy_get "$path"
}

post_or_print() {
	local path=$1 body=$2 fake=${3:-null}
	if [ "$DRY_RUN" = 1 ]; then
		log "  [dry-run] POST /api/$path $(printf '%s' "$body" | redact)"
		printf '%s' "$fake"
		return
	fi
	dokploy_post "$path" "$body"
}

env_get() {
	local line
	while IFS= read -r line; do
		if [ "${line#"$1="}" != "$line" ]; then
			printf '%s\n' "${line#"$1="}"
			return
		fi
	done <<<"$2"
}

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
		cf PUT "$bucket_path/$R2_BUCKET/lifecycle" "$(jq -c --arg id "$LIFECYCLE_RULE" --argjson age "$LIFECYCLE_SECONDS" \
			'{rules: (. + [{id: $id, enabled: true, conditions: {prefix: ""},
				deleteObjectsTransition: {condition: {type: "Age", maxAge: $age}}}])}' <<<"$rules")" >/dev/null
	fi
}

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

setup_project() {
	step "Dokploy project $DOKPLOY_PROJECT"
	local projects project created
	projects=$(get_or_fake project.all '[]')
	project=$(jq -c --arg n "$DOKPLOY_PROJECT" 'first(.[] | select(.name == $n)) // empty' <<<"$projects")
	if [ -n "$project" ]; then
		skip "the project exists"
		PROJECT_ID=$(jq -r '.projectId' <<<"$project")
		PRODUCTION_ENV_ID=$(jq -r 'first(.environments[] | select(.isDefault or .name == "production")) | .environmentId' <<<"$project")
		[ -n "$PRODUCTION_ENV_ID" ] && [ "$PRODUCTION_ENV_ID" != null ] || die "the project has no production environment"
	else
		act "create the project"
		created=$(post_or_print project.create "$(jq -nc --arg n "$DOKPLOY_PROJECT" '{name: $n}')" \
			'{"projectId":"<projectId>","environment":{"environmentId":"<environmentId>"}}')
		PROJECT_ID=$(jq -r '.projectId' <<<"$created")
		PRODUCTION_ENV_ID=$(jq -r '.environment.environmentId' <<<"$created")
		project='{"environments":[]}'
	fi
	PROJECT_JSON=$project
}

setup_staging_environment() {
	step "Dokploy environment $STAGING_ENV"
	local id
	id=$(jq -r --arg n "$STAGING_ENV" 'first(.environments[] | select(.name == $n) | .environmentId) // empty' <<<"$PROJECT_JSON")
	if [ -n "$id" ]; then
		skip "the environment exists"
	else
		act "create the environment"
		id=$(post_or_print environment.create "$(jq -nc --arg n "$STAGING_ENV" --arg p "$PROJECT_ID" '{name: $n, projectId: $p}')" \
			'{"environmentId":"<staging environmentId>"}' | jq -r '.environmentId')
	fi
	STAGING_ENV_ID=$id
}

service_id() {
	jq -r --arg env "$1" --arg kind "$2" --arg key "$3" --arg n "$4" \
		'first(.environments[] | select(.environmentId == $env) | .[$kind][]? | select(.name == $n) | .[$key]) // empty' \
		<<<"$PROJECT_JSON"
}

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
		id=$(post_or_print postgres.create "$body" "{\"postgresId\":\"<$env_name postgresId>\"}" | jq -r '.postgresId')
		act "deploy the database"
		post_or_print postgres.deploy "$(jq -nc --arg id "$id" '{postgresId: $id}')" >/dev/null
	fi
	db=$(get_or_fake "postgres.one?postgresId=$id" \
		'{"databaseUser":"fitally","databasePassword":"<password>","appName":"<db host>","databaseName":"fitally"}')
	jq -r '"postgresql://\(.databaseUser):\(.databasePassword)@\(.appName):5432/\(.databaseName)"' <<<"$db"
}

setup_app() {
	local env_id=$1 env_name=$2 name=$3 dockerfile=$4 branch=$5 auto_deploy=$6 owner=${GITHUB_REPO%%/*} repo=${GITHUB_REPO#*/}
	step "Dokploy application $name ($env_name)"
	APP_CHANGED=0
	APP_ID=$(service_id "$env_id" applications applicationId "$name")
	if [ -n "$APP_ID" ]; then
		skip "the application exists"
		APP_JSON=$(get_or_fake "application.one?applicationId=$APP_ID" '{}')
	else
		act "create the application"
		APP_ID=$(post_or_print application.create \
			"$(jq -nc --arg n "$name" --arg env "$env_id" '{name: $n, appName: $n, environmentId: $env}')" \
			"{\"applicationId\":\"<$name ($env_name) applicationId>\"}" | jq -r '.applicationId')
		APP_JSON='{}'
		APP_CHANGED=1
	fi

	if jq -e --arg o "$owner" --arg r "$repo" --arg b "$branch" --argjson auto "$auto_deploy" \
		'.sourceType == "github" and .owner == $o and .repository == $r and .githubId != null and .branch == $b
		 and (($auto | not) or (.triggerType == "push" and (.watchPaths // []) == []))' \
		<<<"$APP_JSON" >/dev/null; then
		skip "the source is $GITHUB_REPO, branch $branch"
	else
		act "set the source to $GITHUB_REPO, branch $branch"
		post_or_print application.saveGithubProvider "$(jq -nc --arg id "$APP_ID" --arg o "$owner" --arg r "$repo" --arg b "$branch" --arg g "$GITHUB_PROVIDER_ID" \
			'{applicationId: $id, owner: $o, repository: $r, branch: $b, buildPath: "/", githubId: $g,
			  triggerType: "push", enableSubmodules: false, watchPaths: []}')" >/dev/null
		APP_CHANGED=1
	fi

	if jq -e --arg f "$dockerfile" '.buildType == "dockerfile" and .dockerfile == $f' <<<"$APP_JSON" >/dev/null; then
		skip "the build type is Dockerfile ($dockerfile)"
	else
		act "set the build type to Dockerfile ($dockerfile)"
		post_or_print application.saveBuildType "$(jq -nc --arg id "$APP_ID" --arg f "$dockerfile" \
			'{applicationId: $id, buildType: "dockerfile", dockerfile: $f, dockerContextPath: "",
			  dockerBuildStage: "", herokuVersion: null, railpackVersion: null}')" >/dev/null
		APP_CHANGED=1
	fi

	if jq -e --argjson auto "$auto_deploy" '.autoDeploy == $auto' <<<"$APP_JSON" >/dev/null; then
		skip "auto-deploy is $auto_deploy"
	else
		act "set auto-deploy to $auto_deploy"
		post_or_print application.update "$(jq -nc --arg id "$APP_ID" --argjson auto "$auto_deploy" \
			'{applicationId: $id, autoDeploy: $auto}')" >/dev/null
	fi
}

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
	post_or_print application.saveEnvironment "$(jq -nc --arg id "$APP_ID" --arg env "$env" --argjson app "$APP_JSON" \
		'{applicationId: $id, env: $env, buildArgs: ($app.buildArgs // null),
		  buildSecrets: ($app.buildSecrets // null), createEnvFile: ($app.createEnvFile // false)}')" >/dev/null
	APP_JSON=$(jq -c --arg env "$env" '.env = $env' <<<"$APP_JSON")
	APP_CHANGED=1
}

add_domain() {
	local host=$1 domains
	domains=$(get_or_fake "domain.byApplicationId?applicationId=$APP_ID" '[]')
	if jq -e --arg h "$host" 'any(.[]; .host == $h)' <<<"$domains" >/dev/null; then
		skip "the domain $host exists"
	else
		act "add the domain $host (port 3000, HTTPS with Let's Encrypt)"
		post_or_print domain.create "$(jq -nc --arg id "$APP_ID" --arg h "$host" \
			'{applicationId: $id, host: $h, path: "/", port: 3000, https: true,
			  certificateType: "letsencrypt", domainType: "application"}')" >/dev/null
	fi
}

has_env() {
	[ -n "$(env_get "$1" "$(jq -r '.env // ""' <<<"$APP_JSON")")" ]
}

deploy_if_changed() {
	if [ "$APP_CHANGED" = 1 ]; then
		act "deploy the application"
		post_or_print application.deploy "$(jq -nc --arg id "$APP_ID" '{applicationId: $id}')" >/dev/null
	fi
}

setup_main_app() {
	local database_url=$1
	setup_app "$PRODUCTION_ENV_ID" production "$APP_NAME" Dockerfile main false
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

setup_staging_branch() {
	step "GitHub branch $STAGING_BRANCH"
	if [ "$DRY_RUN" = 1 ]; then
		act "create the branch $STAGING_BRANCH from the head of main, if it does not exist"
		return
	fi
	local refs sha
	refs=$(gh api "repos/$GITHUB_REPO/git/matching-refs/heads/$STAGING_BRANCH")
	if jq -e --arg ref "refs/heads/$STAGING_BRANCH" 'any(.[]; .ref == $ref)' <<<"$refs" >/dev/null; then
		skip "the branch exists"
		return
	fi
	sha=$(gh api "repos/$GITHUB_REPO/git/ref/heads/main" | jq -r '.object.sha')
	act "create the branch from the head of main"
	gh api --method POST "repos/$GITHUB_REPO/git/refs" \
		-f "ref=refs/heads/$STAGING_BRANCH" -f "sha=$sha" >/dev/null
}

STAGING_ONLY_VARS=("SYNC_FRESH_START=1")

setup_staging_app() {
	local database_url=$1 production_env=$2
	setup_app "$STAGING_ENV_ID" "$STAGING_ENV" "$STAGING_APP_NAME" Dockerfile "$STAGING_BRANCH" true
	STAGING_APP_ID=$APP_ID
	add_domain "$STAGING_DOMAIN"

	local vars=("ORIGIN=https://$STAGING_DOMAIN" "DATABASE_URL=$database_url") key
	for key in ALLOWED_EMAIL GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET; do
		vars+=("$key=$(env_get "$key" "$production_env")")
	done
	has_env BETTER_AUTH_SECRET || vars+=("BETTER_AUTH_SECRET=$(openssl rand -base64 32)")
	vars+=("${STAGING_ONLY_VARS[@]}")
	save_env "${vars[@]}"
	deploy_if_changed
}

setup_backup_service() {
	local database_url=$1
	setup_app "$PRODUCTION_ENV_ID" production "$BACKUP_SERVICE" backup.Dockerfile main false
	local vars=("DATABASE_URL=$database_url" "R2_ACCOUNT_ID=$CLOUDFLARE_ACCOUNT_ID" "R2_BUCKET=$R2_BUCKET")
	if has_env AGE_RECIPIENT; then
		skip "the backup service has its age public key"
	else
		make_age_key
		vars+=("AGE_RECIPIENT=$AGE_RECIPIENT")
	fi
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
	schedules=$(get_or_fake "schedule.list?id=$APP_ID&scheduleType=application" '[]')
	if jq -e --arg n "$SCHEDULE_NAME" 'any(.[]; .name == $n)' <<<"$schedules" >/dev/null; then
		skip "the schedule exists"
	else
		act "add the schedule: bash command \"backup\" at \"$SCHEDULE_CRON\" in $BACKUP_TIMEZONE"
		post_or_print schedule.create "$(jq -nc --arg id "$APP_ID" --arg n "$SCHEDULE_NAME" --arg c "$SCHEDULE_CRON" --arg tz "$BACKUP_TIMEZONE" \
			'{name: $n, cronExpression: $c, shellType: "bash", command: "backup", scheduleType: "application",
			  applicationId: $id, enabled: true, timezone: $tz}')" >/dev/null
	fi
}

find_github_provider() {
	if [ -n "${DOKPLOY_GITHUB_ID:-}" ]; then
		GITHUB_PROVIDER_ID=$DOKPLOY_GITHUB_ID
		return
	fi
	local providers count
	providers=$(get_or_fake github.githubProviders '[{"githubId":"<githubId>"}]')
	count=$(jq 'length' <<<"$providers")
	[ "$count" -gt 0 ] || die "Dokploy has no GitHub provider. Connect GitHub in Dokploy first (Settings > Git)."
	[ "$count" = 1 ] || die "Dokploy has $count GitHub providers. Set DOKPLOY_GITHUB_ID to the one to use."
	GITHUB_PROVIDER_ID=$(jq -r '.[0].githubId' <<<"$providers")
}

setup_github_environment() {
	step "GitHub environment $GITHUB_ENVIRONMENT of $GITHUB_REPO"
	if [ "$DRY_RUN" = 1 ]; then
		act "create the environment, if it does not exist"
		act "let only the branch main use the environment"
		return
	fi
	local environments="repos/$GITHUB_REPO/environments"
	local environment="$environments/$GITHUB_ENVIRONMENT"
	local policies="$environment/deployment-branch-policies"
	local selected='(.deployment_branch_policy | .protected_branches == false and .custom_branch_policies == true)'
	local is_main='(.name == "main" and .type == "branch")'
	local found extra id
	found=$(gh api "$environments?per_page=100")
	if jq -e --arg n "$GITHUB_ENVIRONMENT" "any(.environments[]; .name == \$n and $selected)" <<<"$found" >/dev/null; then
		skip "the environment exists and only selected branches can use it"
	else
		act "create the environment, or limit it to selected branches"
		printf '%s' '{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}' |
			gh api --method PUT "$environment" --input - >/dev/null
	fi

	found=$(gh api "$policies?per_page=100")
	extra=$(jq -r ".branch_policies[] | select($is_main | not) | .id" <<<"$found")
	for id in $extra; do
		act "delete the rule $id, which lets other branches or tags use the environment"
		gh api --method DELETE "$policies/$id" >/dev/null
	done
	if jq -e "any(.branch_policies[]; $is_main)" <<<"$found" >/dev/null; then
		skip "the branch main can use the environment"
	else
		act "let the branch main use the environment"
		gh api --method POST "$policies" -f name=main -f type=branch >/dev/null
	fi

	found=$(gh api "$environment")
	jq -e "$selected" <<<"$found" >/dev/null ||
		die "the GitHub environment $GITHUB_ENVIRONMENT is open to all branches. This run set no secret there."
	found=$(gh api "$policies?per_page=100")
	jq -e ".branch_policies | length == 1 and all(.[]; $is_main)" <<<"$found" >/dev/null ||
		die "the GitHub environment $GITHUB_ENVIRONMENT is not limited to the branch main. This run set no secret there."
}

DEPLOY_SECRETS=(DOKPLOY_URL DOKPLOY_API_KEY DOKPLOY_APPLICATION_ID DOKPLOY_STAGING_APPLICATION_ID)

setup_github_secrets() {
	step "GitHub secrets of the environment $GITHUB_ENVIRONMENT"
	local name
	for name in "${DEPLOY_SECRETS[@]}"; do
		act "set the secret $name"
		if [ "$DRY_RUN" = 0 ]; then
			case "$name" in
			DOKPLOY_URL) printf '%s' "${DOKPLOY_URL%/}" ;;
			DOKPLOY_API_KEY) printf '%s' "$DOKPLOY_API_KEY" ;;
			DOKPLOY_APPLICATION_ID) printf '%s' "$MAIN_APP_ID" ;;
			DOKPLOY_STAGING_APPLICATION_ID) printf '%s' "$STAGING_APP_ID" ;;
			esac | gh secret set "$name" --env "$GITHUB_ENVIRONMENT" --repo "$GITHUB_REPO"
		fi
	done
}

delete_repository_secrets() {
	step "Old repository-level copies of the secrets"
	local name found deleted=0
	if [ "$DRY_RUN" = 1 ]; then
		for name in "${DEPLOY_SECRETS[@]}"; do
			act "delete the repository secret $name, if it exists"
		done
		return
	fi
	found=$(gh api "repos/$GITHUB_REPO/actions/secrets?per_page=100")
	for name in "${DEPLOY_SECRETS[@]}"; do
		if jq -e --arg n "$name" 'any(.secrets[]; .name == $n)' <<<"$found" >/dev/null; then
			act "delete the repository secret $name"
			gh secret delete "$name" --repo "$GITHUB_REPO"
			deleted=1
		fi
	done
	if [ "$deleted" = 1 ]; then
		log "  IMPORTANT: Any pushed branch could read the old secrets. If this run used the same Dokploy"
		log "  API key, make a new one, run this script again with it, then delete the old key in Dokploy."
	else
		skip "there are none"
	fi
}

setup_github_variable() {
	step "GitHub variable STAGING_URL"
	act "set the variable STAGING_URL to https://$STAGING_DOMAIN"
	[ "$DRY_RUN" = 1 ] ||
		gh variable set STAGING_URL --repo "$GITHUB_REPO" --body "https://$STAGING_DOMAIN"
}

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
	STAGING_DOMAIN=$STAGING_SUBDOMAIN.$FITALLY_DOMAIN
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
	setup_staging_environment
	staging_db=$(setup_postgres "$STAGING_ENV_ID" "$STAGING_ENV" "$STAGING_DB_SERVICE")
	setup_staging_branch
	setup_staging_app "$staging_db" "$MAIN_APP_ENV"
	setup_github_environment
	setup_github_secrets
	delete_repository_secrets
	setup_github_variable

	cat >&2 <<-EOF

		Done. Next steps (docs/deploy.md):
		  - In Dokploy, open $BACKUP_SERVICE > Schedules and run "$SCHEDULE_NAME" once. The last
		    line of its log must be: uploaded postgres/fitally-<date and time>.dump.age
		  - Open https://$FITALLY_DOMAIN/api/health when the first deploy is done.
		  - Open https://$STAGING_DOMAIN/api/health when the first staging deploy is done.
	EOF
}

main
