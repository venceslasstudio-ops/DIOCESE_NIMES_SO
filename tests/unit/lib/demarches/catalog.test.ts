import { describe, it, expect } from 'vitest'

import { DEMARCHES, DEMARCHES_VERSION } from '../../../../lib/demarches/catalog'
import {
  demarcheSchema,
  demarchesCatalogSchema,
  DEMARCHE_QUI_CONTACTER,
} from '../../../../lib/demarches/schema'

describe('lib/demarches/catalog', () => {
  it('exporte une version valide (semver-like)', () => {
    expect(DEMARCHES_VERSION).toMatch(/^\d+\.\d+$/)
  })

  it('contient exactement 8 démarches', () => {
    expect(DEMARCHES).toHaveLength(8)
  })

  it('valide chaque entrée individuellement avec Zod', () => {
    for (const demarche of DEMARCHES) {
      const result = demarcheSchema.safeParse(demarche)
      if (!result.success) {
        throw new Error(
          `Demarche "${demarche.slug}" invalide : ${JSON.stringify(result.error.issues, null, 2)}`,
        )
      }
    }
  })

  it('valide le catalogue entier avec Zod', () => {
    const result = demarchesCatalogSchema.safeParse(DEMARCHES)
    expect(result.success).toBe(true)
  })

  it('a des slugs uniques', () => {
    const slugs = DEMARCHES.map((d) => d.slug)
    const unique = new Set(slugs)
    expect(unique.size).toBe(slugs.length)
  })

  it('couvre les 8 démarches canoniques requises', () => {
    const slugs = DEMARCHES.map((d) => d.slug).sort()
    expect(slugs).toEqual(
      [
        'bapteme',
        'confession',
        'confirmation',
        'mariage',
        'obseques',
        'premiere-communion',
        'premiere-fois',
        'profession-de-foi',
      ].sort(),
    )
  })

  it("n'utilise que des valeurs autorisées pour quiContacter", () => {
    for (const demarche of DEMARCHES) {
      expect(DEMARCHE_QUI_CONTACTER as readonly string[]).toContain(demarche.quiContacter)
    }
  })

  it('marque obsèques comme urgent et avec urgence-obseques', () => {
    const obseques = DEMARCHES.find((d) => d.slug === 'obseques')
    expect(obseques).toBeDefined()
    expect(obseques!.urgence).toBe('urgent')
    expect(obseques!.quiContacter).toBe('urgence-obseques')
  })

  it("n'a pas de cout indicatif chiffré (offrande libre ou null)", () => {
    for (const demarche of DEMARCHES) {
      if (demarche.coutIndicatif === null) continue
      // Si un coût est mentionné, il ne doit jamais contenir un tarif chiffré euro/€
      expect(demarche.coutIndicatif).not.toMatch(/\d+\s*€/)
    }
  })

  it('a au moins une étape de parcours par démarche', () => {
    for (const demarche of DEMARCHES) {
      expect(demarche.parcours.length).toBeGreaterThan(0)
    }
  })
})
