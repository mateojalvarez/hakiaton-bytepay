#!/usr/bin/env bash
# Build en Vercel: corre migrate deploy solo si RUN_MIGRATIONS_ON_BUILD=true.
# Si la DB ya tiene tablas (import Neon), corré antes: npm run prisma:baseline

set -euo pipefail

if [[ "${RUN_MIGRATIONS_ON_BUILD:-false}" == "true" ]]; then
  if [[ -z "${DATABASE_URL:-}" ]]; then
    echo "RUN_MIGRATIONS_ON_BUILD=true pero DATABASE_URL no está definida." >&2
    exit 1
  fi
  echo "→ prisma migrate deploy..."
  npx prisma migrate deploy
else
  echo "→ Saltando migrate deploy (RUN_MIGRATIONS_ON_BUILD no está activo)."
fi

echo "→ next build..."
npx next build
