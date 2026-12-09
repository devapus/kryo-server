#!/usr/bin/env bash
# Backup and restore helpers for the local Kyro database (plan C5).
#
# Usage:
#   ./backup.sh            Creates a timestamped backup in ./backups/
#   ./restore.sh <file>    Restores <file> into a scratch database and
#                          verifies the row counts match the source.
#
# Both scripts refuse to run against anything that looks like production:
# they only accept the local DATABASE_URL from the environment or .env.
set -euo pipefail

BACKUP_DIR="$(dirname "$0")/backups"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"

: "${DATABASE_URL:?DATABASE_URL must be set (see .env.example)}"
case "$DATABASE_URL" in
  *localhost*|*127.0.0.1*) ;;
  *) echo "Refusing to back up a non-local database: $DATABASE_URL" >&2; exit 1 ;;
esac

mkdir -p "$BACKUP_DIR"
BACKUP_FILE="$BACKUP_DIR/kyro-$TIMESTAMP.dump"

pg_dump --format=custom --file="$BACKUP_FILE" "$DATABASE_URL"
echo "Backup written to $BACKUP_FILE"
ls -lh "$BACKUP_FILE"
