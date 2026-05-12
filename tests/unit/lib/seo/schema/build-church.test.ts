import { describe, it, expect } from 'vitest'
import { buildChurch } from '../../../../../lib/seo/schema/build-church'

describe('buildChurch', () => {
  it('produit un Church avec types multiples', () => {
    const out = buildChurch({
      name: 'Paroisse Test',
      url: 'https://example.com/paroisse/test',
    })
    expect(out['@type']).toEqual(['Church', 'PlaceOfWorship'])
  })

  it('inclut geo, horaires et parentOrganization', () => {
    const out = buildChurch({
      name: 'Test',
      url: 'https://example.com',
      address: {
        streetAddress: '1 rue Test',
        addressLocality: 'Nîmes',
        postalCode: '30000',
        addressCountry: 'FR',
      },
      geo: { latitude: 43.8, longitude: 4.3 },
      openingHours: [{ dayOfWeek: 'Sunday', opens: '10:00', closes: '11:30' }],
      parentOrganization: { name: 'Diocèse', url: 'https://diocese.fr' },
    })
    expect(out.address).toBeDefined()
    expect(out.geo).toEqual({ '@type': 'GeoCoordinates', latitude: 43.8, longitude: 4.3 })
    expect(out.openingHoursSpecification).toHaveLength(1)
    expect(out.parentOrganization).toBeDefined()
  })

  it('omet geo si absent', () => {
    const out = buildChurch({ name: 'Test', url: 'https://example.com' })
    expect(out.geo).toBeUndefined()
  })
})
