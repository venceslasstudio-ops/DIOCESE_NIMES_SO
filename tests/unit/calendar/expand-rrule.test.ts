import { describe, it, expect } from 'vitest'
import { expandEvenementOccurrences } from '@/lib/calendar/expand-rrule'
import type { Evenement } from '@/payload-types'

/**
 * Helpers pour construire un Evenement minimal pour les tests.
 * Les champs Payload non utilisés par expand-rrule sont castés.
 */
function makeEvenement(overrides: Partial<Evenement>): Evenement {
  return {
    id: 1,
    titre: 'Test',
    slug: 'test',
    dateDebut: '2026-10-04T08:00:00.000Z',
    dateFin: null,
    paroisses: [],
    categorie: 'messe',
    rrule: null,
    ...overrides,
  } as unknown as Evenement
}

/** Renvoie l'heure murale "HH:mm" de `date` en Europe/Paris. */
function parisHourMinute(date: Date): string {
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

describe('expandEvenementOccurrences — Europe/Paris (DST safe)', () => {
  it('WEEKLY traversant été→hiver garde 10:00 heure de Paris', () => {
    // 4 oct 2026 dim 10:00 Paris = 08:00 UTC (CEST, +02:00)
    // Le passage à l'heure d'hiver 2026 a lieu le 25 oct 2026.
    // À partir du 25 oct, 10:00 Paris = 09:00 UTC (CET, +01:00).
    const evenement = makeEvenement({
      dateDebut: '2026-10-04T08:00:00.000Z',
      rrule: 'FREQ=WEEKLY;BYDAY=SU',
    })

    const occurrences = expandEvenementOccurrences(
      evenement,
      new Date('2026-10-01T00:00:00.000Z'),
      new Date('2026-11-15T00:00:00.000Z'),
    )

    expect(occurrences.length).toBeGreaterThanOrEqual(6)
    for (const occ of occurrences) {
      expect(parisHourMinute(occ.dateDebut)).toBe('10:00')
    }

    // Vérifie que les UTC sont bien différents avant/après le passage DST.
    const before = occurrences.find((o) => o.dateDebut < new Date('2026-10-25T00:00:00.000Z'))
    const after = occurrences.find((o) => o.dateDebut >= new Date('2026-10-25T00:00:00.000Z'))
    expect(before).toBeDefined()
    expect(after).toBeDefined()
    if (!before || !after) throw new Error('occurrences attendues')
    expect(before.dateDebut.getUTCHours()).toBe(8)
    expect(after.dateDebut.getUTCHours()).toBe(9)
  })

  it('MONTHLY 1er vendredi du mois — heure murale stable', () => {
    // Premier vendredi de janvier 2026 = 2 janv. 18h30 Paris = 17:30 UTC (CET).
    const evenement = makeEvenement({
      dateDebut: '2026-01-02T17:30:00.000Z',
      rrule: 'FREQ=MONTHLY;BYDAY=1FR',
    })
    const occurrences = expandEvenementOccurrences(
      evenement,
      new Date('2026-01-01T00:00:00.000Z'),
      new Date('2026-12-31T23:59:59.000Z'),
    )

    expect(occurrences).toHaveLength(12)
    for (const occ of occurrences) {
      expect(parisHourMinute(occ.dateDebut)).toBe('18:30')
      // Doit tomber un vendredi (jour 5 en heure de Paris).
      const weekday = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Europe/Paris',
        weekday: 'long',
      }).format(occ.dateDebut)
      expect(weekday).toBe('Friday')
    }
  })

  it('YEARLY produit la bonne occurrence chaque année', () => {
    const evenement = makeEvenement({
      dateDebut: '2026-08-15T09:00:00.000Z', // 11:00 Paris (CEST)
      rrule: 'FREQ=YEARLY',
    })
    const occurrences = expandEvenementOccurrences(
      evenement,
      new Date('2026-01-01T00:00:00.000Z'),
      new Date('2029-01-01T00:00:00.000Z'),
    )
    expect(occurrences).toHaveLength(3)
    for (const occ of occurrences) {
      expect(parisHourMinute(occ.dateDebut)).toBe('11:00')
    }
  })

  it('RRULE avec COUNT=3 limite à 3 occurrences', () => {
    const evenement = makeEvenement({
      dateDebut: '2026-05-10T08:00:00.000Z', // 10:00 Paris
      rrule: 'FREQ=WEEKLY;COUNT=3',
    })
    const occurrences = expandEvenementOccurrences(
      evenement,
      new Date('2026-05-01T00:00:00.000Z'),
      new Date('2026-12-31T00:00:00.000Z'),
    )
    expect(occurrences).toHaveLength(3)
  })

  it('RRULE avec UNTIL respecte la borne et garde l\'heure murale', () => {
    const evenement = makeEvenement({
      dateDebut: '2026-10-04T08:00:00.000Z', // 10:00 Paris CEST
      rrule: 'FREQ=WEEKLY;UNTIL=20261108T235959Z',
    })
    const occurrences = expandEvenementOccurrences(
      evenement,
      new Date('2026-10-01T00:00:00.000Z'),
      new Date('2026-12-01T00:00:00.000Z'),
    )
    // 4, 11, 18, 25 oct + 1, 8 nov => 6 occurrences
    expect(occurrences.length).toBe(6)
    for (const occ of occurrences) {
      expect(parisHourMinute(occ.dateDebut)).toBe('10:00')
    }
  })

  it('événement ponctuel (sans rrule) passe inchangé dans la fenêtre', () => {
    const evenement = makeEvenement({
      dateDebut: '2026-05-10T08:00:00.000Z',
      rrule: null,
    })
    const occurrences = expandEvenementOccurrences(
      evenement,
      new Date('2026-05-01T00:00:00.000Z'),
      new Date('2026-05-31T00:00:00.000Z'),
    )
    expect(occurrences).toHaveLength(1)
    expect(occurrences[0]?.dateDebut.toISOString()).toBe('2026-05-10T08:00:00.000Z')
  })
})
