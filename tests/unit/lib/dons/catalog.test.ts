import { describe, it, expect } from 'vitest'

import { DONATION_CHANNELS, CATALOG_VERSION } from '../../../../lib/dons/catalog'
import {
  donationChannelSchema,
  donationsCatalogSchema,
  URL_WHITELIST,
} from '../../../../lib/dons/schema'

describe('lib/dons/catalog', () => {
  it('exporte une version valide (semver-like)', () => {
    expect(CATALOG_VERSION).toMatch(/^\d+\.\d+$/)
  })

  it('contient exactement 6 canaux', () => {
    expect(DONATION_CHANNELS).toHaveLength(6)
  })

  it('valide chaque entrée individuellement avec Zod', () => {
    for (const canal of DONATION_CHANNELS) {
      const result = donationChannelSchema.safeParse(canal)
      if (!result.success) {
        throw new Error(
          `Canal "${canal.slug}" invalide : ${JSON.stringify(result.error.issues, null, 2)}`,
        )
      }
    }
  })

  it('valide le catalogue entier avec Zod', () => {
    const result = donationsCatalogSchema.safeParse(DONATION_CHANNELS)
    expect(result.success).toBe(true)
  })

  it('a des slugs uniques', () => {
    const slugs = DONATION_CHANNELS.map((c) => c.slug)
    const unique = new Set(slugs)
    expect(unique.size).toBe(slugs.length)
  })

  it('couvre les 6 canaux requis', () => {
    const slugs = DONATION_CHANNELS.map((c) => c.slug).sort()
    expect(slugs).toEqual(
      [
        'denier',
        'legs-donation',
        'mission-paroissiale',
        'quete-en-ligne',
        'soutien-pretre',
        'urgence-caritative',
      ].sort(),
    )
  })

  it('toutes les URLs externes utilisent HTTPS et un domaine whitelisté', () => {
    for (const canal of DONATION_CHANNELS) {
      const url = canal.redirection.url
      expect(url).toMatch(/^https:\/\//)
      const hostname = new URL(url).hostname.toLowerCase()
      const allowed = URL_WHITELIST.some((d) => hostname === d || hostname.endsWith(`.${d}`))
      expect(allowed).toBe(true)
    }
  })

  it('tous les liens externes ont rel="noopener noreferrer" si openInNewTab', () => {
    for (const canal of DONATION_CHANNELS) {
      if (canal.redirection.openInNewTab) {
        expect(canal.redirection.rel).toBe('noopener noreferrer')
      }
    }
  })

  it('aucune URL ne contient de query param suspect', () => {
    for (const canal of DONATION_CHANNELS) {
      const lower = canal.redirection.url.toLowerCase()
      expect(lower).not.toContain('javascript:')
      expect(lower).not.toContain('data:')
      expect(lower).not.toContain('<script')
    }
  })

  it('le denier est déductible à 66 %', () => {
    const denier = DONATION_CHANNELS.find((c) => c.slug === 'denier')
    expect(denier).toBeDefined()
    expect(denier!.deductionFiscale.eligible).toBe(true)
    expect(denier!.deductionFiscale.pourcentage).toBe(66)
  })

  it('la quête en ligne est non déductible', () => {
    const quete = DONATION_CHANNELS.find((c) => c.slug === 'quete-en-ligne')
    expect(quete).toBeDefined()
    expect(quete!.deductionFiscale.eligible).toBe(false)
  })
})
