import { describe, it, expect } from 'vitest'

import {
  getContactForDemarche,
  getDemarcheForParoisse,
  sanitizeEmail,
  sanitizeTel,
} from '../../../../lib/demarches/get-contact-for-paroisse'
import type { Demarche } from '../../../../lib/demarches/schema'

const baseDemarche = (overrides: Partial<Demarche>): Demarche =>
  ({
    slug: 'test',
    titre: 'Test',
    sousTitre: 'Sous-titre',
    icone: 'cross',
    categorie: 'sacrement',
    audience: ['tous'],
    urgence: 'standard',
    resume: 'Résumé de test pour la démarche.',
    prerequis: [],
    parcours: [{ etape: 'Étape', description: 'Description longue.' }],
    quiContacter: 'pretre',
    delaiTypique: 'Aucun',
    coutIndicatif: null,
    documentsRequis: [],
    liensComplementaires: [],
    schemaFaq: [],
    ...overrides,
  }) as Demarche

const settings = {
  urgencyPhone: '06 08 93 81 07',
  urgencyLabel: 'Veille obsèques',
}

describe('sanitizeTel', () => {
  it('renvoie null pour une valeur absente', () => {
    expect(sanitizeTel(null)).toBeNull()
    expect(sanitizeTel(undefined)).toBeNull()
    expect(sanitizeTel('')).toBeNull()
  })

  it('accepte un numéro français formaté', () => {
    expect(sanitizeTel('04 66 12 34 56')).toBe('04 66 12 34 56')
  })

  it('rejette une valeur évidemment invalide', () => {
    expect(sanitizeTel('<script>alert(1)</script>')).toBeNull()
    expect(sanitizeTel('abc')).toBeNull()
  })
})

describe('sanitizeEmail', () => {
  it('accepte une adresse valide', () => {
    expect(sanitizeEmail('cure@paroisse.fr')).toBe('cure@paroisse.fr')
  })

  it('rejette une chaîne sans @', () => {
    expect(sanitizeEmail('pas-un-email')).toBeNull()
  })
})

describe('getContactForDemarche', () => {
  it('renvoie toujours urgencyPhone pour urgence-obseques, même avec paroisse', () => {
    const result = getContactForDemarche({
      demarche: baseDemarche({ quiContacter: 'urgence-obseques', urgence: 'urgent' }),
      paroisse: { nom: 'Bethléem', telephone: '04 66 99 99 99', email: 'a@b.fr' } as any,
      settings,
    })
    expect(result.tel).toBe('06 08 93 81 07')
    expect(result.isUrgent).toBe(true)
    expect(result.label).toBe('Veille obsèques')
  })

  it('utilise le tel de la paroisse si dispo pour pretre', () => {
    const result = getContactForDemarche({
      demarche: baseDemarche({ quiContacter: 'pretre' }),
      paroisse: { nom: 'Bethléem', telephone: '04 66 12 34 56', email: 'a@b.fr' } as any,
      settings,
    })
    expect(result.tel).toBe('04 66 12 34 56')
    expect(result.email).toBe('a@b.fr')
    expect(result.label).toBe('Paroisse Bethléem')
  })

  it('fallback sur urgencyPhone si paroisse sans tel', () => {
    const result = getContactForDemarche({
      demarche: baseDemarche({ quiContacter: 'permanence' }),
      paroisse: null,
      settings,
    })
    expect(result.tel).toBe('06 08 93 81 07')
  })
})

describe('getDemarcheForParoisse', () => {
  it("renvoie la démarche pure si pas d'override", () => {
    const d = baseDemarche({ slug: 'bapteme' })
    expect(getDemarcheForParoisse(d, 'bethleem')).toEqual(d)
  })

  it('merge les overrides si présents', () => {
    const d = baseDemarche({
      slug: 'mariage',
      delaiTypique: 'Standard',
      paroisseSpecifique: {
        caissargues: { delaiTypique: 'Prévoir 12 mois' },
      },
    })
    const result = getDemarcheForParoisse(d, 'caissargues')
    expect(result.delaiTypique).toBe('Prévoir 12 mois')
    expect(result.slug).toBe('mariage')
  })
})
