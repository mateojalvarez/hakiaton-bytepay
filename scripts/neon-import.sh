#!/usr/bin/env bash
# Importa schema + datos de Postgres local (Docker) a Neon.
#
# Uso:
#   export NEON_DATABASE_URL="postgresql://user:pass@ep-xxx.region.aws.neon.tech/neondb?sslmode=require"
#   ./scripts/neon-import.sh              # schema (Prisma) + datos
#   ./scripts/neon-import.sh --schema-only
#   ./scripts/neon-import.sh --data-only  # requiere schema ya aplicado en Neon
#
# En Neon usá la URL **direct** (sin "-pooler"), no la pooled.
# Dashboard Neon → Connection details → "Direct connection"

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

LOCAL_URL="${LOCAL_DATABASE_URL:-postgresql://bytepay:bytepay@localhost:5432/bytepay_radar}"
NEON_URL="${NEON_DATABASE_URL:-${DATABASE_URL:-}}"

MODE="full"
if [[ "${1:-}" == "--schema-only" ]]; then
  MODE="schema"
elif [[ "${1:-}" == "--data-only" ]]; then
  MODE="data"
elif [[ -n "${1:-}" ]]; then
  echo "Uso: $0 [--schema-only | --data-only]" >&2
  exit 1
fi

if [[ -z "$NEON_URL" ]]; then
  echo "ERROR: Definí NEON_DATABASE_URL (o DATABASE_URL) con la URL directa de Neon." >&2
  echo '  export NEON_DATABASE_URL="postgresql://...@ep-xxx....neon.tech/neondb?sslmode=require"' >&2
  exit 1
fi

if [[ "$NEON_URL" == *"-pooler"* ]]; then
  echo "AVISO: Estás usando la URL pooled de Neon. Para migrate/pg_restore conviene la URL direct (sin -pooler)." >&2
fi

DUMP_FILE="${ROOT_DIR}/.neon-import.dump"

pg_dump_local() {
  if docker ps --format '{{.Names}}' | grep -qx bytepay-radar-postgres; then
    echo "→ Dump local vía Docker (bytepay-radar-postgres)..."
    docker exec bytepay-radar-postgres \
      pg_dump -U bytepay -d bytepay_radar --no-owner --no-acl --clean --if-exists -F c \
      > "$DUMP_FILE"
    return
  fi

  if ! command -v pg_dump >/dev/null 2>&1; then
    echo "ERROR: No hay contenedor Docker ni pg_dump local. Levantá Docker: docker compose up -d" >&2
    exit 1
  fi

  echo "→ Dump local vía pg_dump..."
  pg_dump "$LOCAL_URL" --no-owner --no-acl --clean --if-exists -F c -f "$DUMP_FILE"
}

pg_restore_neon() {
  if ! command -v pg_restore >/dev/null 2>&1; then
    echo "→ pg_restore vía contenedor postgres:16-alpine..."
    docker run --rm -i \
      -v "${DUMP_FILE}:/dump.dump:ro" \
      postgres:16-alpine \
      pg_restore --no-owner --no-acl --clean --if-exists -d "$NEON_URL" /dump.dump
    return
  fi

  echo "→ Restaurando en Neon..."
  pg_restore --no-owner --no-acl --clean --if-exists -d "$NEON_URL" "$DUMP_FILE"
}

apply_schema() {
  echo "→ Aplicando migraciones Prisma en Neon..."
  DATABASE_URL="$NEON_URL" npx prisma migrate deploy
}

baseline_schema() {
  echo "→ Registrando historial de migraciones (baseline)..."
  DATABASE_URL="$NEON_URL" bash "$ROOT_DIR/scripts/prisma-baseline.sh"
}

import_data_only() {
  pg_dump_local
  pg_restore_neon
  rm -f "$DUMP_FILE"
}

import_full() {
  # Restaurar dump primero; migrate deploy antes del restore borra _prisma_migrations.
  import_data_only
  if DATABASE_URL="$NEON_URL" npx prisma migrate deploy 2>/dev/null; then
    echo "→ migrate deploy OK tras restore."
  else
    echo "→ migrate deploy falló (DB con tablas sin historial). Aplicando baseline..."
    baseline_schema
  fi
}

case "$MODE" in
  schema)
    apply_schema
    echo "✓ Schema aplicado en Neon."
    ;;
  data)
    import_data_only
    echo "✓ Datos importados en Neon."
    ;;
  full)
    import_full
    echo "✓ Schema + datos importados en Neon."
    ;;
esac

echo ""
echo "Listo. En Vercel configurá:"
echo "  DATABASE_URL = URL pooled de Neon (para la app en runtime)"
echo "  (opcional en build) misma direct URL si migrate deploy falla con pooled"
