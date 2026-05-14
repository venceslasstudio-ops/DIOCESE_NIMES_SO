#!/usr/bin/env bash
set -euo pipefail

# Backup PostgreSQL → pg_dump → gzip → GPG
# Variables requises :
#   DATABASE_URL, GPG_RECIPIENT

DATE="$(date +%Y-%m-%d)"
DUMP_FILE="/tmp/backup-${DATE}.sql"
GZ_FILE="${DUMP_FILE}.gz"
GPG_FILE="${GZ_FILE}.gpg"

echo "📦 Starting PostgreSQL backup for ${DATE}..."

# 1. pg_dump
echo "   → pg_dump..."
pg_dump "${DATABASE_URL}" \
  --no-owner \
  --no-privileges \
  --clean \
  --if-exists \
  > "${DUMP_FILE}"

# 2. gzip
echo "   → gzip..."
gzip -9 "${DUMP_FILE}"

# 3. GPG encrypt
echo "   → GPG encrypt..."
gpg --batch --yes --trust-model always \
  --encrypt --recipient "${GPG_RECIPIENT}" \
  --output "${GPG_FILE}" \
  "${GZ_FILE}"

# 4. Cleanup local files (le fichier GPG est conservé pour l'upload par le workflow)
rm -f "${DUMP_FILE}" "${GZ_FILE}"

echo "✅ Backup completed: ${GPG_FILE}"
