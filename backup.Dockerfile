# syntax=docker/dockerfile:1

# The backup service. It idles, and a Dokploy schedule runs `backup` in it every
# night. It holds only the age public key, never the private key.
# Auto-deploy is off: after a merge that changes this file or scripts/backup.sh,
# deploy fitally-backup by hand in Dokploy.

# pg_dump must be the same major version as the Postgres server, or newer.
# Dokploy creates Postgres 18 by default.
FROM postgres:18-alpine
RUN apk add --no-cache bash age rclone ca-certificates
COPY scripts/backup.sh /usr/local/bin/backup
RUN chmod 755 /usr/local/bin/backup
USER postgres
CMD ["sleep", "infinity"]
