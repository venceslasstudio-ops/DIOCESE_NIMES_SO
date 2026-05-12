import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GET } from '../../../app/api/horaires/next-mass/route'

vi.mock('../../../lib/horaires/get-next-mass', () => ({
  getNextMass: vi.fn(),
}))

import { getNextMass } from '../../../lib/horaires/get-next-mass'

describe('/api/horaires/next-mass', () => {
  beforeEach(() => {
    vi.mocked(getNextMass).mockReset()
  })

  it('GET sans param utilise default "toutes" et retourne 200', async () => {
    vi.mocked(getNextMass).mockResolvedValue({
      paroisseSlug: 'bethleem',
      paroisseNom: 'Bethléem',
      paroisseCouleur: '#7a9e7e',
      paroisseLat: null,
      paroisseLng: null,
      paroisseAdresse: null,
      dateTime: '2026-05-13T18:30:00+02:00',
      source: 'regulier',
      label: 'Messe de semaine',
      eventSlug: null,
      couleurLiturgique: 'vert',
      fete: null,
      imminent: false,
      finished: false,
    })

    const request = new Request('http://localhost:3000/api/horaires/next-mass')
    const response = await GET(request)
    expect(response.status).toBe(200)

    const json = (await response.json()) as unknown
    expect(json).toHaveProperty('label', 'Messe de semaine')

    const cc = response.headers.get('Cache-Control')
    expect(cc).toContain('s-maxage=60')
    expect(cc).toContain('stale-while-revalidate=300')
  })

  it('GET avec paroisse invalide retourne 422', async () => {
    const request = new Request('http://localhost:3000/api/horaires/next-mass?paroisse=invalid')
    const response = await GET(request)
    expect(response.status).toBe(422)
    const json = (await response.json()) as { error?: string }
    expect(json.error).toContain('invalide')
  })

  it('GET avec paroisse=bethleem retourne 200 + structure correcte', async () => {
    vi.mocked(getNextMass).mockResolvedValue({
      paroisseSlug: 'bethleem',
      paroisseNom: 'Bethléem',
      paroisseCouleur: '#7a9e7e',
      paroisseLat: null,
      paroisseLng: null,
      paroisseAdresse: null,
      dateTime: '2026-05-13T18:30:00+02:00',
      source: 'regulier',
      label: 'Messe dominicale',
      eventSlug: null,
      couleurLiturgique: 'vert',
      fete: null,
      imminent: false,
      finished: false,
    })

    const request = new Request('http://localhost:3000/api/horaires/next-mass?paroisse=bethleem')
    const response = await GET(request)
    expect(response.status).toBe(200)
    const json = (await response.json()) as unknown
    expect(json).toHaveProperty('paroisseSlug', 'bethleem')
  })
})
