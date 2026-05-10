// lib/calendar/expand-rrule.ts
import { RRule } from 'rrule'
import type { Evenement } from '@/payload-types'

export interface EvenementOccurrence {
  evenementId: string
  slug?: string
  titre: string
  dateDebut: Date
  dateFin: Date | null
  paroisses: string[]
  categorie: string
  categorieSpeciale?: string
  lieu?: string
}

const TZ = 'Europe/Paris'

/**
 * Convertit une date UTC en heure murale Paris (YYYY, M, D, H, m, s) pour initialiser
 * un RRule qui respecte les changements DST.
 * RRule en mode "local" (sans Z) traite les dates générées comme du local time, puis
 * on les re-encode en UTC via le même décalage TZ.
 */
function toParisWallClock(date: Date): {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
} {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]))
  return {
    year: parseInt(parts.year ?? '0', 10),
    month: parseInt(parts.month ?? '1', 10),
    day: parseInt(parts.day ?? '1', 10),
    hour: parseInt(parts.hour ?? '0', 10),
    minute: parseInt(parts.minute ?? '0', 10),
    second: parseInt(parts.second ?? '0', 10),
  }
}

/**
 * Interprète une date « heure murale Paris » (year, month, day, hour, minute, second)
 * et retourne le Date UTC correspondant.
 */
function fromParisWallClock(wall: {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}): Date {
  // Approche : construire une chaîne ISO locale, en testant l'offset DST exact via
  // Intl.DateTimeFormat round-trip.
  // On commence par une estimation UTC naïve, puis on corrige l'offset.
  const pad = (n: number, len = 2) => String(n).padStart(len, '0')
  const localStr = `${String(wall.year)}-${pad(wall.month)}-${pad(wall.day)}T${pad(wall.hour)}:${pad(wall.minute)}:${pad(wall.second)}`

  // Estimation grossière : on suppose UTC+1 (CET) → +3600 s
  let estimate = new Date(`${localStr}+01:00`)

  // Itération de correction : l'écart entre l'heure murale estimée et l'heure murale
  // réelle donne la correction à appliquer.
  for (let i = 0; i < 3; i++) {
    const actual = toParisWallClock(estimate)
    const diffMs =
      (wall.hour - actual.hour) * 3_600_000 +
      (wall.minute - actual.minute) * 60_000 +
      (wall.second - actual.second) * 1_000
    if (diffMs === 0) break
    estimate = new Date(estimate.getTime() + diffMs)
  }
  return estimate
}

/**
 * Étend une règle de récurrence (RRULE) d'un événement dans une plage de dates donnée.
 * Les occurrences respectent l'heure murale de Paris (DST safe).
 *
 * @param evenement L'événement contenant la règle.
 * @param rangeStart La date de début de l'intervalle de recherche.
 * @param rangeEnd La date de fin de l'intervalle de recherche.
 * @returns Un tableau des occurrences générées.
 */
export function expandEvenementOccurrences(
  evenement: Evenement,
  rangeStart: Date,
  rangeEnd: Date,
): EvenementOccurrence[] {
  const baseStart = new Date(evenement.dateDebut)
  const duration = evenement.dateFin
    ? new Date(evenement.dateFin).getTime() - baseStart.getTime()
    : 0

  if (!evenement.rrule) {
    if (baseStart >= rangeStart && baseStart <= rangeEnd) {
      return [
        {
          evenementId: evenement.id as unknown as string,
          slug: evenement.slug ?? undefined,
          titre: evenement.titre,
          dateDebut: baseStart,
          dateFin: evenement.dateFin ? new Date(evenement.dateFin) : null,
          paroisses: (evenement.paroisses as { slug: string }[]).map((p) => p.slug),
          categorie: evenement.categorie,
          categorieSpeciale: evenement.categorieSpeciale ?? undefined,
          lieu: evenement.lieu ?? undefined,
        },
      ]
    }
    return []
  }

  // Heure murale Paris du start de l'événement
  const wallStart = toParisWallClock(baseStart)

  // RRule en mode "local" : DTSTART sans Z → les occurrences sont en local time
  const rule = new RRule({
    ...RRule.parseString(evenement.rrule),
    dtstart: new Date(
      Date.UTC(
        wallStart.year,
        wallStart.month - 1,
        wallStart.day,
        wallStart.hour,
        wallStart.minute,
        wallStart.second,
      ),
    ),
  })

  // Fenêtre en heure murale Paris (pour que RRule "local" fonctionne)
  const wallRangeStart = toParisWallClock(rangeStart)
  const wallRangeEnd = toParisWallClock(rangeEnd)

  const localRangeStart = new Date(
    Date.UTC(
      wallRangeStart.year,
      wallRangeStart.month - 1,
      wallRangeStart.day,
      wallRangeStart.hour,
      wallRangeStart.minute,
      wallRangeStart.second,
    ),
  )
  const localRangeEnd = new Date(
    Date.UTC(
      wallRangeEnd.year,
      wallRangeEnd.month - 1,
      wallRangeEnd.day,
      wallRangeEnd.hour,
      wallRangeEnd.minute,
      wallRangeEnd.second,
    ),
  )

  return rule.between(localRangeStart, localRangeEnd, true).map((localDate) => {
    // Réinterprète la date générée par RRule (qui est en UTC mais représente
    // du local time) comme une date Paris → UTC correct
    const wall = {
      year: localDate.getUTCFullYear(),
      month: localDate.getUTCMonth() + 1,
      day: localDate.getUTCDate(),
      hour: localDate.getUTCHours(),
      minute: localDate.getUTCMinutes(),
      second: localDate.getUTCSeconds(),
    }
    const utcDate = fromParisWallClock(wall)
    return {
      evenementId: evenement.id as unknown as string,
      slug: evenement.slug ?? undefined,
      titre: evenement.titre,
      dateDebut: utcDate,
      dateFin: duration > 0 ? new Date(utcDate.getTime() + duration) : null,
      paroisses: (evenement.paroisses as { slug: string }[]).map((p) => p.slug),
      categorie: evenement.categorie,
      categorieSpeciale: evenement.categorieSpeciale ?? undefined,
      lieu: evenement.lieu ?? undefined,
    }
  })
}
