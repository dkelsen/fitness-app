#!/usr/bin/env bash
# The names of the Dokploy services of FitAlly. scripts/setup.sh makes the services
# with these names, and the staging scripts find them by these names.
# Sourced by scripts/setup.sh and scripts/lib/dokploy.sh.
# shellcheck disable=SC2034 # The scripts that source this file use the names.

# The production environment (the default environment of the project).
APP_NAME=fitally
DB_SERVICE=fitally-db
BACKUP_SERVICE=fitally-backup
# The staging environment.
STAGING_ENV=staging
STAGING_APP_NAME=fitally-staging
STAGING_DB_SERVICE=fitally-staging-db
