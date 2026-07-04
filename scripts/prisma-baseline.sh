#!/usr/bin/env bash
# Marca todas las migraciones como ya aplicadas en una DB existente (sin _prisma_migrations).
# Usar cuando importaste datos con pg_restore o tenés tablas creadas a mano.
#
# Uso:
#   export DATABASE_URL="postgresql://...neon.tech/neondb?sslmode=require"
#   ./scripts/prisma-baseline.sh

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

DB_URL="${DATABASE_URL:-${NEON_DATABASE_URL:-}}"

if [[ -z "$DB_URL" ]]; then
  echo "ERROR: Definí DATABASE_URL o NEON_DATABASE_URL." >&2
  exit 1
fi

MIGRATIONS_DIR="$ROOT_DIR/prisma/migrations"
if [[ ! -d "$MIGRATIONS_DIR" ]]; then
  echo "ERROR: No existe prisma/migrations. ¿Están commiteadas en git?" >&2
  exit 1
fi

echo "→ Baseline de migraciones en la base..."

for migration_dir in "$MIGRATIONS_DIR"/*/; do
  migration="$(basename "$migration_dir")"
  [[ "$migration" == "*" ]] && continue
  echo "  · resolve --applied $migration"
  DATABASE_URL="$DB_URL" npx prisma migrate resolve --applied "$migration"
done

echo ""
echo "✓ Baseline listo. Verificá con:"
echo "  DATABASE_URL=\"\$DATABASE_URL\" npx prisma migrate deploy"
