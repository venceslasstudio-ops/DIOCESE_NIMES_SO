#!/usr/bin/env sh
# Régénère payload-types.ts puis re-stage le fichier si modifié.
# Appelé par lint-staged quand collections/, globals/ ou payload.config.ts changent.
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if ! pnpm -s payload:generate:types; then
  echo "⚠  payload:generate:types a échoué (DB offline ?). Les types n'ont PAS été régénérés." >&2
  echo "   Relance 'pnpm payload:generate:types' manuellement avant de commit." >&2
  exit 1
fi

if ! git diff --quiet -- payload-types.ts 2>/dev/null; then
  git add payload-types.ts
fi
