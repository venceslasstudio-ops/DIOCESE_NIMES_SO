/**
 * Map slug → token CSS couleur paroisse.
 * Utiliser var(--c-secondary) comme fallback.
 */
export const PAROISSE_COLOR_MAP: Record<string, string> = {
  bethleem: 'var(--p-bethleem)',
  'notre-dame-des-enfants': 'var(--p-nde)',
  caissargues: 'var(--p-caissargues)',
  'saint-pierre': 'var(--p-stpierre)',
  'saint-cesaire': 'var(--p-stcesaire)',
}

export function getParoisseColor(slug: string | null | undefined): string {
  if (!slug) return 'var(--c-secondary)'
  return PAROISSE_COLOR_MAP[slug] ?? 'var(--c-secondary)'
}
