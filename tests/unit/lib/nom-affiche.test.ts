import { describe, it, expect } from 'vitest'

import { getNomAffiche } from '@/lib/vie-paroisse/nom-affiche'

describe('getNomAffiche', () => {
  describe('consentementPublication === true', () => {
    it('retourne le nom complet', () => {
      expect(getNomAffiche('Marie Dupont', true)).toBe('Marie Dupont')
    })

    it('retourne un prénom seul inchangé', () => {
      expect(getNomAffiche('Marie', true)).toBe('Marie')
    })

    it('retourne un nom composé inchangé', () => {
      expect(getNomAffiche('Jean-Pierre Martin', true)).toBe('Jean-Pierre Martin')
    })

    it('retourne un nom avec particule inchangé', () => {
      expect(getNomAffiche('Emmanuel de la Tour', true)).toBe('Emmanuel de la Tour')
    })
  })

  describe('consentementPublication === false', () => {
    it('"Marie Dupont" → "Marie D."', () => {
      expect(getNomAffiche('Marie Dupont', false)).toBe('Marie D.')
    })

    it("prénom seul → prénom seul (pas d'initiale)", () => {
      expect(getNomAffiche('Marie', false)).toBe('Marie')
    })

    it('trois mots : prénom + initiale du dernier mot', () => {
      // "Marie Pierre Dupont" → "Marie D." (initiale du dernier mot)
      expect(getNomAffiche('Marie Pierre Dupont', false)).toBe('Marie D.')
    })

    it('initiale en majuscule', () => {
      expect(getNomAffiche('jean martin', false)).toBe('jean M.')
    })

    it('nom avec particule : initiale du dernier mot', () => {
      expect(getNomAffiche('Emmanuel de la Tour', false)).toBe('Emmanuel T.')
    })

    it('espaces multiples normalisés', () => {
      expect(getNomAffiche('  Jean   Dupont  ', false)).toBe('Jean D.')
    })

    it('nom entièrement en majuscules', () => {
      expect(getNomAffiche('MARIE DUPONT', false)).toBe('MARIE D.')
    })

    it("prénom composé avec tiret suivi d'un nom", () => {
      expect(getNomAffiche('Jean-Pierre Durand', false)).toBe('Jean-Pierre D.')
    })
  })
})
