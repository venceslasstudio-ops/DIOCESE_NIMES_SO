import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getHomeliesFeed } from '../homelies'
import { getPayload } from '../../payload/getPayloadHMR'
import { parseHomeliesParams, decodeHomeliesCursor, encodeHomeliesCursor } from '../params-homelies'
import type { Payload } from 'payload'

vi.mock('../../payload/getPayloadHMR', () => ({
  getPayload: vi.fn(),
}))

describe('Homelies Feed', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('parseHomeliesParams validates correct params', () => {
    const params = parseHomeliesParams({ paroisse: 'bethleem', pretre: 'Père Pierre' })
    expect(params.paroisse).toBe('bethleem')
    expect(params.pretre).toBe('Père Pierre')
  })

  it('parseHomeliesParams fallback to undefined for invalid paroisse', () => {
    const params = parseHomeliesParams({ paroisse: 'invalide' })
    expect(params.paroisse).toBeUndefined()
  })

  it('cursor serialization works', () => {
    const cursor = { date: '2024-01-01T10:00:00.000Z', id: 123 }
    const encoded = encodeHomeliesCursor(cursor)
    const decoded = decodeHomeliesCursor(encoded)
    expect(decoded).toEqual(cursor)
  })

  it('getHomeliesFeed applies conditions correctly', async () => {
    const mockFind = vi.fn().mockResolvedValue({ docs: [] })
    vi.mocked(getPayload).mockResolvedValue({ find: mockFind } as unknown as Payload)

    await getHomeliesFeed({ paroisse: 'saint-pierre', pretre: 'Père Jean' })

    expect(mockFind).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'homelies',
        where: {
          and: [
            { 'paroisse.slug': { equals: 'saint-pierre' } },
            { pretre: { equals: 'Père Jean' } },
          ],
        },
      }),
    )
  })
})
