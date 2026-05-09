import { describe, it, expect } from 'vitest'
import { expandEvenementOccurrences } from '@/lib/calendar/expand-rrule'
import type { Evenement } from '@/payload-types'

describe('expandEvenementOccurrences', () => {
  it('1. Événement ponctuel dans la plage → 1 occurrence', () => {
    const evenement = {
      id: '1',
      titre: 'Messe ponctuelle',
      dateDebut: '2026-05-15T10:00:00.000Z',
      dateFin: '2026-05-15T11:00:00.000Z',
      paroisses: [{ slug: 'bethleem' }],
      categorie: 'messe',
    } as unknown as Evenement

    const rangeStart = new Date('2026-05-01T00:00:00.000Z')
    const rangeEnd = new Date('2026-05-31T23:59:59.000Z')

    const occurrences = expandEvenementOccurrences(evenement, rangeStart, rangeEnd)
    expect(occurrences).toHaveLength(1)
    expect(occurrences[0]?.dateDebut).toEqual(new Date('2026-05-15T10:00:00.000Z'))
  })

  it('2. Événement ponctuel hors plage → 0 occurrence', () => {
    const evenement = {
      id: '2',
      titre: 'Messe hors plage',
      dateDebut: '2026-06-15T10:00:00.000Z',
      dateFin: '2026-06-15T11:00:00.000Z',
      paroisses: [{ slug: 'nde' }],
      categorie: 'messe',
    } as unknown as Evenement

    const rangeStart = new Date('2026-05-01T00:00:00.000Z')
    const rangeEnd = new Date('2026-05-31T23:59:59.000Z')

    const occurrences = expandEvenementOccurrences(evenement, rangeStart, rangeEnd)
    expect(occurrences).toHaveLength(0)
  })

  it('3. RRULE FREQ=WEEKLY;BYDAY=MO sur 4 semaines → 4 occurrences', () => {
    const evenement = {
      id: '3',
      titre: 'Réunion hebdomadaire',
      dateDebut: '2026-05-04T18:00:00.000Z', // A Monday
      paroisses: [{ slug: 'caissargues' }],
      categorie: 'reunion',
      rrule: 'FREQ=WEEKLY;BYDAY=MO',
    } as unknown as Evenement

    const rangeStart = new Date('2026-05-01T00:00:00.000Z')
    const rangeEnd = new Date('2026-05-31T23:59:59.000Z')

    const occurrences = expandEvenementOccurrences(evenement, rangeStart, rangeEnd)
    expect(occurrences).toHaveLength(4)
    // May 4, 11, 18, 25
    expect(occurrences[0]?.dateDebut.toISOString()).toContain('2026-05-04T18:00:00.000Z')
    expect(occurrences[3]?.dateDebut.toISOString()).toContain('2026-05-25T18:00:00.000Z')
  })

  it('4. RRULE FREQ=MONTHLY;BYDAY=1FR sur 3 mois → 3 occurrences', () => {
    const evenement = {
      id: '4',
      titre: '1er vendredi',
      dateDebut: '2026-05-01T19:00:00.000Z',
      paroisses: [{ slug: 'nde' }],
      categorie: 'adoration',
      rrule: 'FREQ=MONTHLY;BYDAY=1FR',
    } as unknown as Evenement

    const rangeStart = new Date('2026-05-01T00:00:00.000Z')
    const rangeEnd = new Date('2026-07-31T23:59:59.000Z') // May, June, July

    const occurrences = expandEvenementOccurrences(evenement, rangeStart, rangeEnd)
    expect(occurrences).toHaveLength(3)
    // May 1, June 5, July 3
    expect(occurrences[0]?.dateDebut.toISOString()).toContain('2026-05-01T19:00:00.000Z')
    expect(occurrences[1]?.dateDebut.toISOString()).toContain('2026-06-05T19:00:00.000Z')
    expect(occurrences[2]?.dateDebut.toISOString()).toContain('2026-07-03T19:00:00.000Z')
  })

  it('5. COUNT=2 → exactement 2 occurrences même si plage plus longue', () => {
    const evenement = {
      id: '5',
      titre: 'Formation (2 sessions)',
      dateDebut: '2026-05-05T14:00:00.000Z',
      paroisses: [{ slug: 'st-pierre' }],
      categorie: 'formation',
      rrule: 'FREQ=WEEKLY;COUNT=2',
    } as unknown as Evenement

    const rangeStart = new Date('2026-05-01T00:00:00.000Z')
    const rangeEnd = new Date('2026-07-31T23:59:59.000Z')

    const occurrences = expandEvenementOccurrences(evenement, rangeStart, rangeEnd)
    expect(occurrences).toHaveLength(2)
  })

  it('6. dateFin présent → durée préservée sur chaque occurrence', () => {
    const evenement = {
      id: '6',
      titre: 'Messe du dimanche',
      dateDebut: '2026-05-03T10:30:00.000Z',
      dateFin: '2026-05-03T11:30:00.000Z', // 1 hour duration
      paroisses: [{ slug: 'bethleem' }],
      categorie: 'messe',
      rrule: 'FREQ=WEEKLY',
    } as unknown as Evenement

    const rangeStart = new Date('2026-05-01T00:00:00.000Z')
    const rangeEnd = new Date('2026-05-10T23:59:59.000Z')

    const occurrences = expandEvenementOccurrences(evenement, rangeStart, rangeEnd)
    expect(occurrences).toHaveLength(2) // May 3, May 10

    // Check duration is 1 hour for both
    const occ1Start = occurrences[0]?.dateDebut.getTime() ?? 0
    const occ1End = occurrences[0]?.dateFin?.getTime() ?? 0
    expect(occ1End - occ1Start).toBe(60 * 60 * 1000)

    const occ2Start = occurrences[1]?.dateDebut.getTime() ?? 0
    const occ2End = occurrences[1]?.dateFin?.getTime() ?? 0
    expect(occ2End - occ2Start).toBe(60 * 60 * 1000)
  })
})
