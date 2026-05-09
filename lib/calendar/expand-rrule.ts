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

/**
 * Étend une règle de récurrence (RRULE) d'un événement dans une plage de dates donnée.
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

  const rule = RRule.fromString(
    `DTSTART:${baseStart.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z\nRRULE:${evenement.rrule}`,
  )
  return rule.between(rangeStart, rangeEnd, true).map((date) => ({
    evenementId: evenement.id as unknown as string,
    slug: evenement.slug ?? undefined,
    titre: evenement.titre,
    dateDebut: date,
    dateFin: duration > 0 ? new Date(date.getTime() + duration) : null,
    paroisses: (evenement.paroisses as { slug: string }[]).map((p) => p.slug),
    categorie: evenement.categorie,
    categorieSpeciale: evenement.categorieSpeciale ?? undefined,
    lieu: evenement.lieu ?? undefined,
  }))
}
