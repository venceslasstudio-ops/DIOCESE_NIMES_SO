import {
  addDays,
  subDays,
  isWithinInterval,
  startOfDay,
  nextSunday,
  previousSunday,
  isSameDay,
  isAfter,
} from 'date-fns'

export type LiturgicalSeasonId = 'avent' | 'noel' | 'careme' | 'paques' | 'ordinaire'

export interface LiturgicalPeriod {
  name: string
  season: LiturgicalSeasonId
  start: Date
  end: Date
  colorClass: string
}

/**
 * Calcule la date de Pâques pour une année donnée (Algorithme de Meeus/Jones/Butcher)
 */
export function getEasterDate(year: number): Date {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1 // 0-indexed
  const day = ((h + l - 7 * m + 114) % 31) + 1

  return new Date(year, month, day)
}

/**
 * Retourne l'année liturgique associée à une date.
 * L'année liturgique N commence au 1er dimanche de l'Avent de l'année N-1.
 */
export function getLiturgicalYear(date: Date): number {
  const currentYear = date.getFullYear()
  const christmas = new Date(currentYear, 11, 25) // 25 décembre
  let firstSundayOfAdvent = subDays(previousSunday(christmas), 21)

  // Si Noël est un dimanche, le dimanche précédent est le 18 déc, moins 21 jours = 27 nov.
  // Gérons explicitement le cas : "Le 4e dimanche avant Noël"
  if (christmas.getDay() === 0) {
    firstSundayOfAdvent = subDays(christmas, 28)
  } else {
    firstSundayOfAdvent = subDays(previousSunday(christmas), 21)
  }

  if (isAfter(date, firstSundayOfAdvent) || isSameDay(date, firstSundayOfAdvent)) {
    return currentYear + 1
  }
  return currentYear
}

/**
 * Calcule tous les temps forts d'une année liturgique complète
 */
export function getLiturgicalSeasons(liturgicalYear: number): LiturgicalPeriod[] {
  const prevYear = liturgicalYear - 1

  // 1. Avent (démarre le 4ème dimanche avant le Noël de l'année précédente)
  const christmasPrev = new Date(prevYear, 11, 25)
  const firstSundayOfAdvent =
    christmasPrev.getDay() === 0
      ? subDays(christmasPrev, 28)
      : subDays(previousSunday(christmasPrev), 21)

  // 2. Noël (jusqu'au Baptême du Seigneur = dimanche après l'Épiphanie le 6 janvier)
  const epiphany = new Date(liturgicalYear, 0, 6)
  const baptismOfTheLord = epiphany.getDay() === 0 ? epiphany : nextSunday(epiphany)

  // 3. Pâques et Carême
  const easter = getEasterDate(liturgicalYear)
  const ashWednesday = subDays(easter, 46)
  const holySaturday = subDays(easter, 1)
  const pentecost = addDays(easter, 49)

  // Fin de l'année liturgique
  const christmasCurrent = new Date(liturgicalYear, 11, 25)
  const nextAdventStart =
    christmasCurrent.getDay() === 0
      ? subDays(christmasCurrent, 28)
      : subDays(previousSunday(christmasCurrent), 21)

  return [
    {
      name: "Temps de l'Avent",
      season: 'avent',
      start: firstSundayOfAdvent,
      end: subDays(christmasPrev, 1), // Jusqu'au 24 décembre inclus
      colorClass: 'bg-purple-100 text-purple-900 dark:bg-purple-900/50 dark:text-purple-200',
    },
    {
      name: 'Temps de Noël',
      season: 'noel',
      start: christmasPrev,
      end: baptismOfTheLord,
      colorClass: 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200',
    },
    {
      name: 'Temps Ordinaire',
      season: 'ordinaire',
      start: addDays(baptismOfTheLord, 1),
      end: subDays(ashWednesday, 1),
      colorClass: 'bg-[#7a9e7e]/20 text-[#2c3b31] dark:bg-[#7a9e7e]/30 dark:text-white', // Aura primary green
    },
    {
      name: 'Temps du Carême',
      season: 'careme',
      start: ashWednesday,
      end: holySaturday,
      colorClass: 'bg-purple-100 text-purple-900 dark:bg-purple-900/50 dark:text-purple-200',
    },
    {
      name: 'Temps de Pâques',
      season: 'paques',
      start: easter,
      end: pentecost,
      colorClass: 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200',
    },
    {
      name: 'Temps Ordinaire',
      season: 'ordinaire',
      start: addDays(pentecost, 1),
      end: subDays(nextAdventStart, 1),
      colorClass: 'bg-[#7a9e7e]/20 text-[#2c3b31] dark:bg-[#7a9e7e]/30 dark:text-white',
    },
  ]
}

/**
 * Récupère la saison liturgique correspondant à une date précise
 */
export function getCurrentLiturgicalSeason(date: Date = new Date()): LiturgicalPeriod {
  const normalizedDate = startOfDay(date)
  const liturgicalYear = getLiturgicalYear(normalizedDate)
  const seasons = getLiturgicalSeasons(liturgicalYear)

  for (const season of seasons) {
    if (isWithinInterval(normalizedDate, { start: season.start, end: season.end })) {
      return season
    }
  }

  // Fallback (ne devrait jamais arriver si la couverture est continue)
  if (!seasons[0]) throw new Error('Liturgical seasons array is empty')
  return seasons[0]
}
