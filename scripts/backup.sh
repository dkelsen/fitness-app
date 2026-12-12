#!/usr/bin/env bash
# Nightly database backup. Dumps Postgres, encrypts the dump for an age public
# key, and uploads it to an EU-jurisdiction Cloudflare R2 bucket.
# The server holds only the public key, so it cannot decrypt the backups.
# An R2 lifecycle rule deletes backups after 30 days.
# Dokploy's built-in backups are not used: their encryption key stays on the
# server, so anyone who gets into the server could read them.
set -euo pipefail

for name in DATABASE_URL AGE_RECIPIENT R2_ACCOUNT_ID R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY R2_BUCKET; do
	if [ -z "${!name:-}" ]; then
		echo "backup failed: $name is not set" >&2
		exit 1
	fi
done
case "$AGE_RECIPIENT" in
AGE-SECRET-KEY-*)
	echo "backup failed: AGE_RECIPIENT must be the public key (age1...), not the private key" >&2
	exit 1
	;;
esac

ts=$(date -u +%Y-%m-%dT%H-%M-%SZ)
object="postgres/fitally-$ts.dump.age"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# The custom format is already compressed. Encrypt into a file first, so a
# failed dump never leaves a partial backup in the bucket.
pg_dump --format=custom --no-owner --no-acl "$DATABASE_URL" |
	age --encrypt --recipient "$AGE_RECIPIENT" --output "$work/backup.age"

rclone copyto \
	--s3-provider=Cloudflare \
	--s3-access-key-id="$R2_ACCESS_KEY_ID" \
	--s3-secret-access-key="$R2_SECRET_ACCESS_KEY" \
	--s3-endpoint="https://$R2_ACCOUNT_ID.eu.r2.cloudflarestorage.com" \
	--s3-region=auto \
	--s3-no-check-bucket \
	"$work/backup.age" ":s3:$R2_BUCKET/$object"

echo "uploaded $object"
