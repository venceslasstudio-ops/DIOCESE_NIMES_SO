/**
 * Retourne la saison liturgique courante.
 * Stub story 6.4 — sera connecté à lib/liturgique/ complet quand story 3.3 sera livrée.
 * Retourne null si la story 3.3 n'est pas disponible.
 */
export type LiturgicalSeason =
  | 'avent'
  | 'noel'
  | 'careme'
  | 'paques'
  | 'pentecote'
  | 'temps-ordinaire'

export function getCurrentSeason(): LiturgicalSeason | null {
  // TODO story 3.3 : brancher sur lib/liturgique/calendar.ts quand disponible
  return null
}

export const LITURGICAL_SEASON_COLORS: Record<LiturgicalSeason, string> = {
  avent: '#7b5ea7',
  noel: '#c9a84c',
  careme: '#7b5ea7',
  paques: '#c9a84c',
  pentecote: '#c0392b',
  'temps-ordinaire': '#7a9e7e',
}
