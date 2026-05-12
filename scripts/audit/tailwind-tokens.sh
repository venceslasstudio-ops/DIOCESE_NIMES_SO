#!/usr/bin/env bash
# Audit: detect hardcoded Tailwind color classes that should use CSS tokens.
# Exit 0 if no violations; exit 1 if violations found.
# Usage: bash scripts/audit/tailwind-tokens.sh

set -euo pipefail

PATTERNS=(
  'bg-white'
  'bg-black'
  'text-black'
  'text-white'
  'bg-zinc-'
  'text-zinc-'
  'border-zinc-'
  'bg-gray-'
  'text-gray-'
  'border-gray-'
  'bg-slate-'
  'text-slate-'
)

SEARCH_DIRS=("app" "components" "lib")
EXCLUDE_PATTERNS=("node_modules" ".next" "dist" "*.test.*" "*.spec.*")

violations=0

for pattern in "${PATTERNS[@]}"; do
  exclude_args=()
  for ex in "${EXCLUDE_PATTERNS[@]}"; do
    exclude_args+=(--exclude-dir="$ex" --exclude="$ex")
  done

  results=$(grep -rn "${exclude_args[@]}" "$pattern" "${SEARCH_DIRS[@]}" 2>/dev/null || true)
  if [[ -n "$results" ]]; then
    echo "⚠️  Hardcoded Tailwind pattern found: $pattern"
    echo "$results" | head -5
    violations=$((violations + 1))
  fi
done

if [[ $violations -eq 0 ]]; then
  echo "✅ No hardcoded Tailwind color tokens found."
  exit 0
else
  echo ""
  echo "❌ $violations pattern(s) with hardcoded colors found."
  echo "   Migrate these to CSS variables: var(--color-*)"
  exit 1
fi
