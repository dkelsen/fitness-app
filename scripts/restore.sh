#!/usr/bin/env bash
# Restore a nightly backup into an EMPTY Postgres database on the Dokploy server.
# Run it on your own computer. See docs/restore.md.
#
#   scripts/restore.sh --ssh <server> [options]
#
# It downloads a backup from R2 (the newest one, or --backup), decrypts it with
# the age private key, and loads it with pg_restore in the database container,
# over SSH. It stops if the database already has tables. The decrypted dump is
# kept only in a private temporary folder and deleted at the end.
#
# Options:
#   --ssh HOST          the SSH host of the Dokploy server (required)
#   --service NAME      the Dokploy name of the empty database; default: fitally-db-restore
#   --container NAME    the Docker container of the database; default: found from --service
#   --key FILE          the age private key; default: $AGE_KEY_FILE, else it asks
#   --backup NAME       the backup in R2, for example fitally-2026-12-01T03-00-00Z.dump.age;
#                       default: the newest one
#   --file FILE         a backup file that you already downloaded. Then R2 is not used.
#   --dry-run           print each action, call nothing
#
# To download from R2, it reads R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY
# and R2_BUCKET (default fitally-backups) from the environment, and asks for any
# that is not set. Use the values of the fitally-backup service in Dokploy.
#
# On your computer you need: age, ssh, and rclone (only to download from R2).
set -euo pipefail

DB_NAME=fitally
DB_USER=fitally

SSH_HOST="" SERVICE=fitally-db-restore CONTAINER="" KEY_FILE=${AGE_KEY_FILE:-} BACKUP="" LOCAL_FILE="" DRY_RUN=0

usage() {
	sed -n '2,/^set -euo/p' "${BASH_SOURCE[0]}" | sed '$d' | sed 's/^# \{0,1\}//'
}

log() { printf '%s\n' "$*" >&2; }
die() {
	log "restore failed: $*"
	exit 1
}
act() {
	if [ "$DRY_RUN" = 1 ]; then log "[dry-run] would $*"; else log "$*"; fi
}

while [ $# -gt 0 ]; do
	case "$1" in
	--ssh | --service | --container | --key | --backup | --file)
		[ $# -ge 2 ] || die "$1 needs a value"
		case "$1" in
		--ssh) SSH_HOST=$2 ;;
		--service) SERVICE=$2 ;;
		--container) CONTAINER=$2 ;;
		--key) KEY_FILE=$2 ;;
		--backup) BACKUP=${2#postgres/} ;;
		--file) LOCAL_FILE=$2 ;;
		esac
		shift 2
		;;
	--dry-run)
		DRY_RUN=1
		shift
		;;
	-h | --help)
		usage
		exit 0
		;;
	*) die "unknown option: $1 (see --help)" ;;
	esac
done

[ -n "$SSH_HOST" ] || die "--ssh is required (see --help)"

# need NAME "question" [secret]: ask for NAME if it is not set.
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

# remote ARG...: run a command on the server. Each argument is quoted for the remote shell.
remote() {
	local cmd
	cmd=$(printf '%q ' "$@")
	# shellcheck disable=SC2029 # The command is built and quoted here on purpose.
	ssh "$SSH_HOST" "$cmd"
}

# rclone with the R2 credentials in the environment, not in the arguments.
r2() {
	RCLONE_S3_PROVIDER=Cloudflare \
		RCLONE_S3_ACCESS_KEY_ID=$R2_ACCESS_KEY_ID \
		RCLONE_S3_SECRET_ACCESS_KEY=$R2_SECRET_ACCESS_KEY \
		RCLONE_S3_ENDPOINT="https://$R2_ACCOUNT_ID.eu.r2.cloudflarestorage.com" \
		RCLONE_S3_REGION=auto \
		rclone "$@"
}

if [ "$DRY_RUN" = 1 ]; then
	log "Dry run: nothing is called and nothing is written."
else
	require_tools age ssh
	[ -n "$LOCAL_FILE" ] || require_tools rclone
fi

# 1. The private key.
need KEY_FILE "Path to the age private key (fitally-backup.key)"
if [ "$DRY_RUN" = 0 ]; then
	[ -r "$KEY_FILE" ] || die "cannot read the key file $KEY_FILE"
fi

# 2. The database container, and a check that it is empty.
if [ -z "$CONTAINER" ]; then
	if [ "$DRY_RUN" = 1 ]; then
		act "find the container of $SERVICE: ssh $SSH_HOST docker ps --filter name=$SERVICE"
		CONTAINER="<container of $SERVICE>"
	else
		names=$(remote docker ps --filter "name=$SERVICE" --format '{{.Names}}')
		count=$(printf '%s' "$names" | grep -c . || true)
		[ "$count" = 1 ] || die "found $count containers for $SERVICE on $SSH_HOST. Use --container. Found: ${names:-none}"
		CONTAINER=$names
	fi
fi
log "Database container: $CONTAINER on $SSH_HOST"

TABLES_SQL="SELECT count(*) FROM pg_tables WHERE schemaname NOT IN ('pg_catalog', 'information_schema')"
if [ "$DRY_RUN" = 1 ]; then
	act "check that the database has no tables"
else
	tables=$(remote docker exec "$CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -tAc "$TABLES_SQL")
	[ "$tables" = 0 ] || die "the database in $CONTAINER is not empty (it has $tables tables). Restore only into a new, empty database."
	log "The database is empty."
fi

# 3. Get the backup.
work=""
cleanup() { [ -z "$work" ] || rm -rf "$work"; }
trap cleanup EXIT
if [ "$DRY_RUN" = 0 ]; then
	work=$(mktemp -d)
	chmod 700 "$work"
fi

if [ -n "$LOCAL_FILE" ]; then
	[ "$DRY_RUN" = 1 ] || [ -r "$LOCAL_FILE" ] || die "cannot read $LOCAL_FILE"
	encrypted=$LOCAL_FILE
	log "Backup: $LOCAL_FILE"
else
	R2_BUCKET=${R2_BUCKET:-fitally-backups}
	need R2_ACCOUNT_ID "Cloudflare account ID"
	need R2_ACCESS_KEY_ID "R2 access key ID"
	need R2_SECRET_ACCESS_KEY "R2 secret access key" secret
	if [ -z "$BACKUP" ]; then
		if [ "$DRY_RUN" = 1 ]; then
			act "find the newest backup in $R2_BUCKET/postgres/"
			BACKUP="<newest backup>"
		else
			# The names hold the UTC time, so the last name in order is the newest.
			BACKUP=$(r2 lsf --files-only ":s3:$R2_BUCKET/postgres/" | grep '\.dump\.age$' | sort | tail -n 1 || true)
			[ -n "$BACKUP" ] || die "there are no backups in $R2_BUCKET/postgres/"
		fi
	fi
	act "download postgres/$BACKUP from $R2_BUCKET"
	encrypted="$work/backup.dump.age"
	[ "$DRY_RUN" = 1 ] || r2 copyto ":s3:$R2_BUCKET/postgres/$BACKUP" "$encrypted"
fi

# 4. Decrypt it into the private folder.
act "decrypt the backup with $KEY_FILE"
dump="$work/fitally.dump"
if [ "$DRY_RUN" = 0 ]; then
	age --decrypt --identity "$KEY_FILE" --output "$dump" "$encrypted"
fi

# 5. Check the dump, then load it.
act "check the dump with pg_restore --list in $CONTAINER"
if [ "$DRY_RUN" = 0 ]; then
	remote docker exec -i "$CONTAINER" pg_restore --list <"$dump" >/dev/null ||
		die "the dump is not a valid pg_dump archive"
fi

act "load the dump into $DB_NAME in $CONTAINER with pg_restore"
if [ "$DRY_RUN" = 0 ]; then
	remote docker exec -i "$CONTAINER" pg_restore --no-owner --no-acl --exit-on-error \
		-U "$DB_USER" -d "$DB_NAME" <"$dump" ||
		die "pg_restore stopped. Delete $SERVICE in Dokploy, make it again, and run this script again."
fi

# 6. Raise the restore number. The server sends it with every sync, so each Device sees
# that the server went back in time: it sends all its changes again and pulls from the
# start. Changes made after the backup come back that way. Nothing is deleted.
# A database that never synced may have no sync_meta row yet: then the number becomes 1.
RESTORE_NUMBER_SQL="INSERT INTO sync_meta (restore_number) VALUES (1) ON CONFLICT (id) DO UPDATE SET restore_number = sync_meta.restore_number + 1 RETURNING restore_number"
act "raise the restore number"
if [ "$DRY_RUN" = 0 ]; then
	number=$(remote docker exec "$CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 \
		-tAc "$RESTORE_NUMBER_SQL") || number=""
	[[ "$number" =~ ^[0-9]+$ ]] ||
		die "could not raise the restore number (sync_meta). Devices would skip new changes. Fix it before you switch to $SERVICE."
	log "The restore number is now $number."
fi

act "list the restored tables"
if [ "$DRY_RUN" = 0 ]; then
	remote docker exec "$CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -c '\dt *.*' |
		grep -v -e pg_catalog -e information_schema >&2 || true
fi

act "delete the decrypted dump"
cat >&2 <<-EOF

	Restored into $SERVICE. Next steps (docs/restore.md, step 3):
	  - For a test restore, delete $SERVICE in Dokploy.
	  - After a data loss, set DATABASE_URL of fitally and fitally-backup to the internal
	    connection URL of $SERVICE, then deploy both.
EOF
