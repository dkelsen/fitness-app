# syntax=docker/dockerfile:1

FROM postgres:18-alpine
RUN apk add --no-cache bash age rclone ca-certificates
COPY scripts/backup.sh /usr/local/bin/backup
RUN chmod 755 /usr/local/bin/backup
USER postgres
CMD ["sleep", "infinity"]
