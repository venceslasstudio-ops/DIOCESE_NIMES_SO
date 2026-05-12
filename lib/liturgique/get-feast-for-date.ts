import { addDays, isSameDay } from 'date-fns'
import { getEasterDate } from '../utils/liturgical-calendar'
import { getParisComponents } from '../horaires/paris-time'

export interface FeastInfo {
  nom: string
  couleur: 'vert' | 'violet' | 'blanc' | 'rouge' | 'rose' | 'noir'
  solennite: boolean
}

const FIXED_FEASTS: Record<string, FeastInfo> = {
  '12-25': { nom: 'Noël', couleur: 'blanc', solennite: true },
  '11-1': { nom: 'Toussaint', couleur: 'blanc', solennite: true },
  '8-15': { nom: 'Assomption', couleur: 'blanc', solennite: true },
  '1-1': { nom: 'Sainte Marie, Mère de Dieu', couleur: 'blanc', solennite: true },
  '1-6': { nom: 'Épiphanie', couleur: 'blanc', solennite: true },
  '12-8': { nom: 'Immaculée Conception', couleur: 'blanc', solennite: true },
  '11-2': { nom: 'Commémoration des fidèles défunts', couleur: 'noir', solennite: false },
}

/**
 * Retourne la fête / solennité pour une date donnée en Europe/Paris.
 * Pâques est calculée algorithmiquement (Computus / Meeus).
 */
export function getFeastForDate(date: Date): FeastInfo | null {
  const { year, month, day } = getParisComponents(date)
  const key = `${String(month)}-${String(day)}`

  // Fêtes fixes
  const fixed = FIXED_FEASTS[key]
  if (fixed) return fixed

  // Pâques (date mobile)
  const easter = getEasterDate(year)

  // Pour comparer isSameDay, on doit créer une date avec les composantes Paris
  const parisDate = new Date(date.getTime())

  if (isSameDay(parisDate, easter)) {
    return { nom: 'Pâques', couleur: 'blanc', solennite: true }
  }

  // Ascension = Pâques + 39
  const ascension = addDays(easter, 39)
  if (isSameDay(parisDate, ascension)) {
    return { nom: 'Ascension', couleur: 'blanc', solennite: true }
  }

  // Pentecôte = Pâques + 49
  const pentecost = addDays(easter, 49)
  if (isSameDay(parisDate, pentecost)) {
    return { nom: 'Pentecôte', couleur: 'rouge', solennite: true }
  }

  // Sainte Famille = dimanche après Noël (30 déc si Noël est dimanche, sinon dimanche entre 26 et 31)
  // Simplification : si c'est le dimanche 26-30 déc
  const weekday = parisDate.getDay()
  if (weekday === 0 && month === 12 && day >= 26 && day <= 30) {
    return { nom: 'Sainte Famille', couleur: 'blanc', solennite: false }
  }

  return null
}

/** True si `date` est le samedi de la Vigile pascale (veille de Pâques) en Europe/Paris. */
export function isVigilePascale(date: Date): boolean {
  const { year } = getParisComponents(date)
  const easter = getEasterDate(year)
  const holySaturday = addDays(easter, -1)
  return isSameDay(new Date(date.getTime()), holySaturday)
}

/** True si `date` est le premier vendredi du mois en Europe/Paris. */
export function isPremierVendredi(date: Date): boolean {
  const { day } = getParisComponents(date)
  const weekday = new Date(date.getTime()).getDay()
  return weekday === 5 && day <= 7
}

/** True si `date` est la nuit de Noël (24 décembre) en Europe/Paris. */
export function isNuitDeNoel(date: Date): boolean {
  const { month, day } = getParisComponents(date)
  return month === 12 && day === 24
}
