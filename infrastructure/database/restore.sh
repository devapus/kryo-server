#!/usr/bin/env bash
# Restore a backup into a scratch database and verify it (plan C5).
#
# Usage: ./restore.sh <backup-file>
#
# The restore goes to a throwaway database (kyro_restore_test), never to the
# live development database. It then compares table row counts between the
# live database and the restored copy and drops the scratch database.
set -euo pipefail

BACKUP_FILE="${1:?Usage: restore.sh <backup-file>}"
: "${DATABASE_URL:?DATABASE_URL must be set (see .env.example)}"
case "$DATABASE_URL" in
  *localhost*|*127.0.0.1*) ;;
  *) echo "Refusing to restore against a non-local database" >&2; exit 1 ;;
esac

SCRATCH_DB="kyro_restore_test"
STARTED_AT="$(date +%s)"

# Derive a maintenance connection string (connect to the postgres database).
MAINTENANCE_URL="${DATABASE_URL%/kyro?schema=public}/postgres?schema=public"
SCRATCH_URL="${DATABASE_URL%/kyro?schema=public}/$SCRATCH_DB?schema=public"

dropdb --if-exists "$SCRATCH_DB" --maintenance-db=postgres 2>/dev/null || true
createdb "$SCRATCH_DB" --maintenance-db=postgres
pg_restore --dbname="$SCRATCH_URL" --no-owner --no-privileges "$BACKUP_FILE"

echo "Restore complete. Verifying row counts..."
for table in users profiles user_sessions user_preferences interest_categories user_interests user_privacy_settings follows follow_requests blocks mutes audit_logs; do
  live="$(psql "$DATABASE_URL" -t -A -c "SELECT count(*) FROM \"$table\";" 2>/dev/null || echo "?")"
  restored="$(psql "$SCRATCH_URL" -t -A -c "SELECT count(*) FROM \"$table\";" 2>/dev/null || echo "?")"
  printf '%-24s live=%s restored=%s\n' "$table" "$live" "$restored"
  if [ "$live" != "$restored" ]; then
    echo "MISMATCH on $table — investigate before relying on this backup." >&2
    dropdb --if-exists "$SCRATCH_DB" --maintenance-db=postgres
    exit 1
  fi
done

dropdb --if-exists "$SCRATCH_DB" --maintenance-db=postgres
ENDED_AT="$(date +%s)"
echo "Restore verified in $((ENDED_AT - STARTED_AT))s; scratch database dropped."
