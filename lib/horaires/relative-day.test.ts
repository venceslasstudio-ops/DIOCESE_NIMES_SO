import { describe, expect, it } from 'vitest'

import { diffJoursCalendairesParis, libelleJourRelatif } from './relative-day'

// Rappel fuseaux : en été Paris = UTC+2, en hiver UTC+1.

describe('diffJoursCalendairesParis', () => {
  it('retourne 0 pour deux instants du même jour Paris', () => {
    const from = new Date('2026-06-12T06:00:00+02:00')
    const to = new Date('2026-06-12T23:30:00+02:00')
    expect(diffJoursCalendairesParis(from, to)).toBe(0)
  })

  it('retourne 1 pour le lendemain même à 1 h d’écart (23 h 30 → 00 h 30)', () => {
    const from = new Date('2026-06-12T23:30:00+02:00')
    const to = new Date('2026-06-13T00:30:00+02:00')
    expect(diffJoursCalendairesParis(from, to)).toBe(1)
  })

  it('retourne 2 pour vendredi 18 h → dimanche 10 h (40 h, bug audit « dans 1 jour »)', () => {
    const from = new Date('2026-06-12T18:00:00+02:00') // vendredi
    const to = new Date('2026-06-14T10:00:00+02:00') // dimanche
    expect(diffJoursCalendairesParis(from, to)).toBe(2)
  })

  it('utilise le jour Paris, pas le jour UTC (22 h 30 UTC = lendemain 00 h 30 Paris)', () => {
    const from = new Date('2026-06-12T20:00:00Z') // 22 h 00 Paris le 12
    const to = new Date('2026-06-12T22:30:00Z') // 00 h 30 Paris le 13
    expect(diffJoursCalendairesParis(from, to)).toBe(1)
  })

  it('gère l’heure d’hiver (UTC+1)', () => {
    const from = new Date('2026-01-09T23:30:00+01:00') // vendredi soir
    const to = new Date('2026-01-11T10:00:00+01:00') // dimanche matin
    expect(diffJoursCalendairesParis(from, to)).toBe(2)
  })

  it('traverse un changement de mois et d’année', () => {
    const from = new Date('2026-12-31T18:00:00+01:00')
    const to = new Date('2027-01-02T09:00:00+01:00')
    expect(diffJoursCalendairesParis(from, to)).toBe(2)
  })

  it('retourne un nombre négatif quand la cible est passée', () => {
    const from = new Date('2026-06-14T10:00:00+02:00')
    const to = new Date('2026-06-12T18:00:00+02:00')
    expect(diffJoursCalendairesParis(from, to)).toBe(-2)
  })
})

describe('libelleJourRelatif', () => {
  it("« aujourd'hui » pour le même jour Paris", () => {
    const from = new Date('2026-06-12T08:00:00+02:00')
    const to = new Date('2026-06-12T18:30:00+02:00')
    expect(libelleJourRelatif(from, to)).toBe("aujourd'hui")
  })

  it('« demain » pour le lendemain calendaire, même à moins de 24 h', () => {
    const from = new Date('2026-06-12T20:00:00+02:00') // vendredi soir
    const to = new Date('2026-06-13T18:30:00+02:00') // samedi soir (22 h 30 d’écart)
    expect(libelleJourRelatif(from, to)).toBe('demain')
  })

  it('« dans 2 jours » pour vendredi 18 h → dimanche 10 h', () => {
    const from = new Date('2026-06-12T18:00:00+02:00')
    const to = new Date('2026-06-14T10:00:00+02:00')
    expect(libelleJourRelatif(from, to)).toBe('dans 2 jours')
  })

  it('« dans 7 jours » une semaine plus tard', () => {
    const from = new Date('2026-06-12T18:00:00+02:00')
    const to = new Date('2026-06-19T18:00:00+02:00')
    expect(libelleJourRelatif(from, to)).toBe('dans 7 jours')
  })

  it("borne le passé à « aujourd'hui »", () => {
    const from = new Date('2026-06-14T10:00:00+02:00')
    const to = new Date('2026-06-12T18:00:00+02:00')
    expect(libelleJourRelatif(from, to)).toBe("aujourd'hui")
  })
})
