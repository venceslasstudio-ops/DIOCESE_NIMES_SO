/**
 * Couleurs territoriales canoniques des 5 paroisses — source de vérité UI.
 * Ré-étalonnées AAA (≥ 7:1 sur blanc) le 2026-06-11 (DESIGN.md A2).
 * La DB stocke encore une valeur sage legacy sur chaque paroisse (ancien
 * seed) : ce mapping override silencieusement, pas de migration requise.
 */
export const PAROISSE_HEX: Record<string, string> = {
  bethleem: '#7a4d08',
  'notre-dame-des-enfants': '#33567f',
  caissargues: '#7e3f63',
  'saint-pierre': '#93312f',
  'saint-cesaire': '#3a5f44',
}

/** Fonds pastels assortis (texte encre uniquement). */
export const PAROISSE_SOFT_HEX: Record<string, string> = {
  bethleem: '#faf0dc',
  'notre-dame-des-enfants': '#e3edf8',
  caissargues: '#f7e8f1',
  'saint-pierre': '#fbe9e7',
  'saint-cesaire': '#e6f1e8',
}

export function paroisseColor(slug: string | null | undefined): string | null {
  return slug ? (PAROISSE_HEX[slug] ?? null) : null
}

export function paroisseSoftColor(slug: string | null | undefined): string | null {
  return slug ? (PAROISSE_SOFT_HEX[slug] ?? null) : null
}
