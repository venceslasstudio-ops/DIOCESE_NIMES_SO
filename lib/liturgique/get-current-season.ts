import { getCurrentLiturgicalSeason } from '../utils/liturgical-calendar'

export type LiturgicalSeason =
  | 'avent'
  | 'noel'
  | 'careme'
  | 'paques'
  | 'pentecote'
  | 'temps-ordinaire'

export function getCurrentSeason(date: Date = new Date()): LiturgicalSeason | null {
  try {
    const season = getCurrentLiturgicalSeason(date).season
    return season === 'ordinaire' ? 'temps-ordinaire' : season
  } catch {
    return null
  }
}

export const LITURGICAL_SEASON_COLORS: Record<LiturgicalSeason, string> = {
  avent: '#7b5ea7',
  noel: '#c9a84c',
  careme: '#7b5ea7',
  paques: '#c9a84c',
  pentecote: '#c0392b',
  'temps-ordinaire': '#08294a',
}
