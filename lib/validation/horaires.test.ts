import { describe, it, expect } from 'vitest'
import { HoraireSemaineSchema, HorairesSchema } from './horaires'

describe('HoraireSemaineSchema', () => {
  it('valide un horaire semaine correct', () => {
    const result = HoraireSemaineSchema.safeParse({ jour: 'lundi', heure: '18:30' })
    expect(result.success).toBe(true)
  })

  it('valide tous les jours de la semaine', () => {
    const jours = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
    for (const jour of jours) {
      const result = HoraireSemaineSchema.safeParse({ jour, heure: '09:00' })
      expect(result.success).toBe(true)
    }
  })

  it('rejette un jour invalide', () => {
    const result = HoraireSemaineSchema.safeParse({ jour: 'monday', heure: '18:30' })
    expect(result.success).toBe(false)
  })

  it('rejette une heure au format 12h (am/pm)', () => {
    const result = HoraireSemaineSchema.safeParse({ jour: 'lundi', heure: '6:30 PM' })
    expect(result.success).toBe(false)
  })

  it('rejette une heure > 23:59', () => {
    const result = HoraireSemaineSchema.safeParse({ jour: 'lundi', heure: '24:00' })
    expect(result.success).toBe(false)
  })

  it('rejette une heure avec minutes > 59', () => {
    const result = HoraireSemaineSchema.safeParse({ jour: 'lundi', heure: '18:60' })
    expect(result.success).toBe(false)
  })

  it('accepte 00:00 (minuit)', () => {
    const result = HoraireSemaineSchema.safeParse({ jour: 'lundi', heure: '00:00' })
    expect(result.success).toBe(true)
  })

  it('accepte 23:59 (limite haute)', () => {
    const result = HoraireSemaineSchema.safeParse({ jour: 'samedi', heure: '23:59' })
    expect(result.success).toBe(true)
  })
})

describe('HorairesSchema', () => {
  it('valide un objet horaires complet', () => {
    const result = HorairesSchema.safeParse({
      samedi: '18:00',
      dimanche: '10:00',
      semaine: [{ jour: 'mercredi', heure: '18:00' }],
    })
    expect(result.success).toBe(true)
  })

  it('valide un objet vide (tous les champs sont optionnels)', () => {
    const result = HorairesSchema.safeParse({})
    expect(result.success).toBe(true)
  })

  it('applique la valeur default [] pour semaine', () => {
    const result = HorairesSchema.safeParse({})
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.semaine).toEqual([])
  })

  it('accepte null pour samedi (pas de messe du samedi soir)', () => {
    const result = HorairesSchema.safeParse({ samedi: null })
    expect(result.success).toBe(true)
  })

  it('accepte null pour dimanche', () => {
    const result = HorairesSchema.safeParse({ dimanche: null })
    expect(result.success).toBe(true)
  })

  it('rejette une heure de samedi invalide', () => {
    const result = HorairesSchema.safeParse({ samedi: '25:00' })
    expect(result.success).toBe(false)
  })

  it('valide plusieurs horaires semaine', () => {
    const result = HorairesSchema.safeParse({
      semaine: [
        { jour: 'mercredi', heure: '18:00' },
        { jour: 'vendredi', heure: '18:30' },
      ],
    })
    expect(result.success).toBe(true)
  })
})
