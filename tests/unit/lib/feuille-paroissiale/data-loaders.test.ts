import { describe, it, expect } from 'vitest'
import {
  resolveHoraires,
  loadDevotions,
  loadLiturgicalInfo,
} from '@/lib/feuille-paroissiale/data-loaders'
import type { Paroisse } from '@/payload-types'

function makeParoisse(partial: Partial<Paroisse> = {}): Paroisse {
  return {
    id: 1,
    nom: 'Test',
    slug: 'test',
    createdAt: '',
    updatedAt: '',
    ...partial,
  } as Paroisse
}

describe('resolveHoraires', () => {
  it('extrait les horaires hiver par défaut', () => {
    const paroisse = makeParoisse({
      horairesActifs: 'hiver',
      horairesHiver: {
        semaine: [
          { jour: 'mardi', heure: '18h30' },
          { jour: 'dimanche', heure: '10h30' },
        ],
      },
    })
    const result = resolveHoraires(paroisse, new Date())
    expect(result).toHaveLength(2)
    expect(result[0]).toEqual({ jour: 'mardi', heure: '18h30' })
  })

  it('utilise les horaires été quand actifs', () => {
    const paroisse = makeParoisse({
      horairesActifs: 'ete',
      horairesEte: {
        semaine: [{ jour: 'dimanche', heure: '9h00' }],
        samedi: '18h00',
      },
    })
    const result = resolveHoraires(paroisse, new Date())
    expect(result).toHaveLength(2)
    expect(result.map((r) => r.jour)).toContain('samedi')
    expect(result.map((r) => r.jour)).toContain('dimanche')
  })

  it('retourne tableau vide si aucun horaire', () => {
    const paroisse = makeParoisse({ horairesActifs: 'hiver' })
    const result = resolveHoraires(paroisse, new Date())
    expect(result).toEqual([])
  })

  it('ordonne les jours correctement', () => {
    const paroisse = makeParoisse({
      horairesActifs: 'hiver',
      horairesHiver: {
        semaine: [
          { jour: 'dimanche', heure: '10h' },
          { jour: 'lundi', heure: '8h' },
          { jour: 'samedi', heure: '18h' },
        ],
      },
    })
    const result = resolveHoraires(paroisse, new Date())
    expect(result.map((r) => r.jour)).toEqual(['lundi', 'samedi', 'dimanche'])
  })
})

describe('loadDevotions', () => {
  it('retourne les champs confession/adoration/chapelet', () => {
    const paroisse = makeParoisse({
      confession: 'Samedi 17h-18h',
      adoration: 'Jeudi 20h',
    })
    const result = loadDevotions(paroisse)
    expect(result.confession).toBe('Samedi 17h-18h')
    expect(result.adoration).toBe('Jeudi 20h')
    expect(result.chapelet).toBeUndefined()
  })
})

describe('loadLiturgicalInfo', () => {
  it('retourne un objet avec nomDimanche, couleur, tempsLiturgique', () => {
    const weekStart = new Date('2026-05-11') // Lundi après Pâques 2026
    const result = loadLiturgicalInfo(weekStart)
    expect(result.nomDimanche).toBeDefined()
    expect(result.couleur).toBeDefined()
    expect(result.tempsLiturgique).toBeDefined()
  })
})
