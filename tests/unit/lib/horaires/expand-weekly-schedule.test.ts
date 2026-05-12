import { describe, it, expect } from 'vitest'
import { expandWeeklySchedule } from '../../../../lib/horaires/expand-weekly-schedule'
import type { Horaires } from '../../../../lib/validation/horaires'

describe('expandWeeklySchedule', () => {
  const baseParoisse = {
    slug: 'test',
    nom: 'Test',
    couleur: '#ff0000',
  }

  const horaires: Horaires = {
    dimanche: '10:00',
    samedi: '18:30',
    semaine: [
      { jour: 'mercredi', heure: '18:00' },
      { jour: 'vendredi', heure: '18:30' },
    ],
  }

  it('étend les horaires sur 14 jours', () => {
    // 2026-05-09 est un samedi
    const start = new Date('2026-05-09T12:00:00Z')
    const result = expandWeeklySchedule(
      baseParoisse.slug,
      baseParoisse.nom,
      baseParoisse.couleur,
      horaires,
      start,
      14,
    )

    // Doit contenir au moins 2 dimanches + 2 mercredis + 2 vendredis + 2 samedis = ~8 messes
    expect(result.length).toBeGreaterThanOrEqual(8)

    // Vérifie la présence d'un dimanche à 10h
    const dimanche = result.find((r) => r.label === 'Messe dominicale')
    expect(dimanche).toBeDefined()
  })

  it('retourne vide si horaires null', () => {
    const start = new Date('2026-05-09T12:00:00Z')
    const result = expandWeeklySchedule(
      baseParoisse.slug,
      baseParoisse.nom,
      baseParoisse.couleur,
      null,
      start,
      14,
    )
    expect(result).toHaveLength(0)
  })

  it('retourne vide si horaires undefined', () => {
    const start = new Date('2026-05-09T12:00:00Z')
    const result = expandWeeklySchedule(
      baseParoisse.slug,
      baseParoisse.nom,
      baseParoisse.couleur,
      undefined,
      start,
      14,
    )
    expect(result).toHaveLength(0)
  })

  it('génère des dates dans le bon ordre chronologique', () => {
    const start = new Date('2026-05-09T12:00:00Z')
    const result = expandWeeklySchedule(
      baseParoisse.slug,
      baseParoisse.nom,
      baseParoisse.couleur,
      horaires,
      start,
      7,
    )

    for (let i = 1; i < result.length; i++) {
      expect(result[i]!.dateTime.getTime()).toBeGreaterThanOrEqual(
        result[i - 1]!.dateTime.getTime(),
      )
    }
  })
})
