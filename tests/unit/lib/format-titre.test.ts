import { describe, it, expect } from 'vitest'

import { formatTitreVieParoisse } from '@/lib/vie-paroisse/format-titre'

describe('formatTitreVieParoisse', () => {
  describe('type deces', () => {
    it('affiche "Nous prions pour <nom complet>" quand consentement accordé', () => {
      expect(
        formatTitreVieParoisse({
          type: 'deces',
          nomPrincipal: 'Marie Dupont',
          nomSecondaire: null,
          consentementPublication: true,
        }),
      ).toBe('Nous prions pour Marie Dupont')
    })

    it('affiche "Nous prions pour <prénom initiale>" quand consentement refusé', () => {
      expect(
        formatTitreVieParoisse({
          type: 'deces',
          nomPrincipal: 'Marie Dupont',
          nomSecondaire: null,
          consentementPublication: false,
        }),
      ).toBe('Nous prions pour Marie D.')
    })
  })

  describe('type mariage', () => {
    it('affiche les deux noms quand nomSecondaire fourni', () => {
      expect(
        formatTitreVieParoisse({
          type: 'mariage',
          nomPrincipal: 'Paul Martin',
          nomSecondaire: 'Sophie Leblanc',
          consentementPublication: true,
        }),
      ).toBe('Félicitations à Paul Martin et Sophie Leblanc')
    })

    it('fallback "leur famille" quand nomSecondaire absent', () => {
      expect(
        formatTitreVieParoisse({
          type: 'mariage',
          nomPrincipal: 'Paul Martin',
          nomSecondaire: null,
          consentementPublication: true,
        }),
      ).toBe('Félicitations à Paul Martin et leur famille')
    })

    it('masque les noms si consentement refusé', () => {
      expect(
        formatTitreVieParoisse({
          type: 'mariage',
          nomPrincipal: 'Paul Martin',
          nomSecondaire: 'Sophie Leblanc',
          consentementPublication: false,
        }),
      ).toBe('Félicitations à Paul M. et Sophie L.')
    })
  })

  describe('type bapteme', () => {
    it('affiche "Bienvenue à <nom>" quand consentement accordé', () => {
      expect(
        formatTitreVieParoisse({
          type: 'bapteme',
          nomPrincipal: 'Lucas Girard',
          nomSecondaire: null,
          consentementPublication: true,
        }),
      ).toBe('Bienvenue à Lucas Girard')
    })

    it('affiche prénom + initiale si consentement refusé', () => {
      expect(
        formatTitreVieParoisse({
          type: 'bapteme',
          nomPrincipal: 'Lucas Girard',
          nomSecondaire: null,
          consentementPublication: false,
        }),
      ).toBe('Bienvenue à Lucas G.')
    })
  })

  describe('consentementPublication null (traité comme false)', () => {
    it('traite null comme false', () => {
      expect(
        formatTitreVieParoisse({
          type: 'deces',
          nomPrincipal: 'Marie Dupont',
          nomSecondaire: null,
          consentementPublication: null,
        }),
      ).toBe('Nous prions pour Marie D.')
    })
  })

  describe('type inconnu (garde exhaustive)', () => {
    it('retourne un fallback pour un type non prévu', () => {
      const result = formatTitreVieParoisse({
        type: 'inconnu' as 'deces',
        nomPrincipal: 'Test Nom',
        nomSecondaire: null,
        consentementPublication: true,
      })
      expect(typeof result).toBe('string')
      expect(result.length).toBeGreaterThan(0)
    })
  })
})
