#!/usr/bin/env bash
# Plain-SQL backup of the production database. Usage: DATABASE_URL=... tools/backup.sh [outfile]
set -euo pipefail
: "${DATABASE_URL:?set DATABASE_URL}"
out="${1:-3decode-backup-$(date +%Y%m%d-%H%M%S).sql}"
pg_dump --no-owner --no-privileges "$DATABASE_URL" > "$out"
echo "Wrote $out"
