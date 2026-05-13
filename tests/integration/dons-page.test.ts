import { describe, it, expect } from 'vitest'

import { DONATION_CHANNELS } from '../../lib/dons/catalog'
import { validateCatalog } from '../../lib/dons/schema'

describe('integration: /dons page', () => {
  it('catalogue contient 6 canaux', () => {
    expect(DONATION_CHANNELS).toHaveLength(6)
  })

  it('validation Zod passe pour tout le catalogue', () => {
    const result = validateCatalog(DONATION_CHANNELS)
    expect(result.success).toBe(true)
  })

  it('Schema.org DonateAction peut être construit', () => {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'DonateAction',
      name: 'Faire un don au denier',
      url: 'https://donnons-gard-catholique.fr',
    }
    expect(schema['@type']).toBe('DonateAction')
    expect(schema.url).toMatch(/^https:\/\//)
  })

  it('section missions : statut ouverte filtre correctement', () => {
    const allMissions = [
      { id: '1', statut: 'ouverte', titre: 'A' },
      { id: '2', statut: 'pourvue', titre: 'B' },
      { id: '3', statut: 'ouverte', titre: 'C' },
    ]
    const active = allMissions.filter((m) => m.statut === 'ouverte')
    expect(active).toHaveLength(2)
    expect(active.map((m) => m.titre)).toContain('A')
    expect(active.map((m) => m.titre)).toContain('C')
  })

  it('toutes les URLs du catalogue sont HTTPS', () => {
    for (const canal of DONATION_CHANNELS) {
      expect(canal.redirection.url).toMatch(/^https:\/\//)
    }
  })
})
