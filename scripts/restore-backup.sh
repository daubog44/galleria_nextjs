#!/usr/bin/env bash
# Restore a weekly backup into a database (for example a new Neon project or branch).
# Usage: BACKUP_PASSPHRASE=... TARGET_DATABASE_URL=... bash scripts/restore-backup.sh galleria-AAAA-MM-GG.dump.gpg
set -euo pipefail

file=${1:?Indica il file .dump.gpg scaricato da GitHub Actions}
: "${BACKUP_PASSPHRASE:?Imposta BACKUP_PASSPHRASE}"
: "${TARGET_DATABASE_URL:?Imposta TARGET_DATABASE_URL (connessione diretta del database di destinazione)}"

dump=$(mktemp "${TMPDIR:-/tmp}/galleria-restore.XXXXXX")
trap 'rm -f "$dump"' EXIT
gpg --batch --yes --pinentry-mode loopback --passphrase "$BACKUP_PASSPHRASE" --decrypt --output "$dump" "$file"
# --clean replaces existing tables; the target should be a new or disposable database.
pg_restore --clean --if-exists --no-owner --no-privileges --dbname "$TARGET_DATABASE_URL" "$dump"
echo "Ripristino completato."
