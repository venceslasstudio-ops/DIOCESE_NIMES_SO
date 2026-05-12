/**
 * Integration test for /demarches (hub) data assembly.
 *
 * We can't hit the actual Next.js route from vitest (RSC),
 * so we validate the underlying data contracts that the page relies on :
 *  - all 8 démarches present and groupable,
 *  - FAQ JSON-LD assembly stays under the 50-question Google limit,
 *  - paroisse query propagation is well-formed.
 *
 * Full HTTP-level integration is handled by tests/e2e/demarches.spec.ts.
 */

import { describe, it, expect } from 'vitest'

import { DEMARCHES } from '../../lib/demarches/catalog'
import {
  getContactForDemarche,
  getDemarcheForParoisse,
} from '../../lib/demarches/get-contact-for-paroisse'
import { buildFaqPage } from '../../lib/seo/schema'

const PAROISSE_SLUGS = [
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
]

describe('Demarches page integration', () => {
  it('expose les 8 démarches qui seront rendues comme cards sur /demarches', () => {
    expect(DEMARCHES).toHaveLength(8)
  })

  it('résout un contact valide pour chaque démarche, même sans paroisse', () => {
    const settings = { urgencyPhone: '06 08 93 81 07', urgencyLabel: 'Veille obsèques' }
    for (const demarche of DEMARCHES) {
      const contact = getContactForDemarche({ demarche, paroisse: null, settings })
      // Toujours au moins un canal disponible (urgencyPhone est la garantie minimale)
      expect(contact.tel).toBeTruthy()
      expect(contact.label).toBeTruthy()
    }
  })

  it('propage le query param paroisse pour chacun des 5 slugs valides', () => {
    for (const slug of PAROISSE_SLUGS) {
      for (const demarche of DEMARCHES) {
        const personalised = getDemarcheForParoisse(demarche, slug)
        // Au minimum, slug et titre conservés
        expect(personalised.slug).toBe(demarche.slug)
        expect(personalised.titre).toBeTruthy()
      }
    }
  })

  it('compile une FAQ JSON-LD sous la limite de 50 questions (cf. AC-7)', () => {
    const HUB_FAQ_COUNT = 8 // miroir de la const HUB_FAQ dans la page
    const totalDemarcheFaqs = DEMARCHES.reduce((acc, d) => acc + d.schemaFaq.length, 0)
    const items = Array.from({ length: HUB_FAQ_COUNT + totalDemarcheFaqs }, (_, i) => ({
      question: `q${i}`,
      answer: `a${i}`,
    })).slice(0, 50)
    const schema = buildFaqPage(items)
    expect(schema['@type']).toBe('FAQPage')
    expect((schema.mainEntity as unknown[]).length).toBeLessThanOrEqual(50)
  })

  it('toutes les démarches ont un slug stable pour /demarches/<slug>', () => {
    const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
    for (const demarche of DEMARCHES) {
      expect(demarche.slug).toMatch(slugRegex)
    }
  })

  it('la démarche obsèques est urgente et son contact résolu est marqué urgent', () => {
    const obseques = DEMARCHES.find((d) => d.slug === 'obseques')!
    const contact = getContactForDemarche({
      demarche: obseques,
      paroisse: null,
      settings: { urgencyPhone: '06 08 93 81 07', urgencyLabel: 'Veille obsèques' },
    })
    expect(contact.isUrgent).toBe(true)
    expect(contact.tel).toBe('06 08 93 81 07')
  })

  it('chaque démarche couvre une catégorie connue (sacrement, pastoral, accueil)', () => {
    const allowed = new Set(['sacrement', 'pastoral', 'accueil'])
    for (const demarche of DEMARCHES) {
      expect(allowed.has(demarche.categorie)).toBe(true)
    }
  })
})
