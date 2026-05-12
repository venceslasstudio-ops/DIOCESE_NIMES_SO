import { describe, it, expect } from 'vitest'
import {
  getFeastForDate,
  isVigilePascale,
  isPremierVendredi,
  isNuitDeNoel,
} from '../../../../lib/liturgique/get-feast-for-date'

describe('getFeastForDate', () => {
  it('détecte Noël', () => {
    const fete = getFeastForDate(new Date(2026, 11, 25))
    expect(fete?.nom).toBe('Noël')
    expect(fete?.couleur).toBe('blanc')
    expect(fete?.solennite).toBe(true)
  })

  it('détecte Pâques 2026', () => {
    // Pâques 2026 = 5 avril
    const fete = getFeastForDate(new Date(2026, 3, 5))
    expect(fete?.nom).toBe('Pâques')
    expect(fete?.couleur).toBe('blanc')
  })

  it("détecte l'Ascension 2026", () => {
    // Ascension 2026 = Pâques + 39 = 14 mai
    const fete = getFeastForDate(new Date(2026, 4, 14))
    expect(fete?.nom).toBe('Ascension')
  })

  it('détecte la Pentecôte 2026', () => {
    // Pentecôte 2026 = Pâques + 49 = 24 mai
    const fete = getFeastForDate(new Date(2026, 4, 24))
    expect(fete?.nom).toBe('Pentecôte')
    expect(fete?.couleur).toBe('rouge')
  })

  it('retourne null pour un jour ordinaire', () => {
    const fete = getFeastForDate(new Date(2026, 4, 12)) // 12 mai
    expect(fete).toBeNull()
  })
})

describe('isVigilePascale', () => {
  it('détecte le samedi de la Vigile pascale 2026', () => {
    // Pâques 2026 = 5 avril, Vigile = 4 avril
    expect(isVigilePascale(new Date(2026, 3, 4))).toBe(true)
  })

  it('ne détecte pas Pâques comme Vigile', () => {
    expect(isVigilePascale(new Date(2026, 3, 5))).toBe(false)
  })
})

describe('isPremierVendredi', () => {
  it("détecte le premier vendredi d'un mois", () => {
    // 1er mai 2026 est un vendredi (et c'est le premier vendredi du mois)
    expect(isPremierVendredi(new Date(2026, 4, 1))).toBe(true) // vendredi 1er mai
    expect(isPremierVendredi(new Date(2026, 4, 8))).toBe(false) // vendredi 8 mai
  })

  it('détecte correctement', () => {
    // 1er mai 2026 est un vendredi
    const d = new Date(2026, 4, 1)
    expect(d.getDay()).toBe(5) // vendredi
    expect(isPremierVendredi(d)).toBe(true)
  })
})

describe('isNuitDeNoel', () => {
  it('détecte le 24 décembre', () => {
    expect(isNuitDeNoel(new Date(2026, 11, 24))).toBe(true)
  })

  it('ne détecte pas le 25 décembre', () => {
    expect(isNuitDeNoel(new Date(2026, 11, 25))).toBe(false)
  })
})
