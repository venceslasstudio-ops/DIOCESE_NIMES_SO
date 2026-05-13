import { describe, it, expect } from 'vitest'
import { homelieToSearchDoc } from '../../../../../lib/search/mappers/homelie-to-search-doc'
import type { Homelie } from '../../../../../payload-types'

function makeHomelie(overrides: Partial<Homelie> = {}): Homelie {
  return {
    id: 1,
    titre: 'Homélie du dimanche',
    slug: 'homelie-dimanche',
    pretre: 'Père Jean',
    paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' } as never,
    date: '2026-01-12T08:00:00.000Z',
    audio: 1,
    createdAt: '2026-01-12T08:00:00.000Z',
    updatedAt: '2026-01-12T08:00:00.000Z',
    ...overrides,
  } as Homelie
}

describe('homelieToSearchDoc', () => {
  it('mappe une homélie sans transcript', () => {
    const doc = makeHomelie()
    const result = homelieToSearchDoc(doc)
    expect(result).not.toBeNull()
    expect(result!.id).toBe('1')
    expect(result!.indexName).toBe('homelies')
    expect(result!.title).toBe('Homélie du dimanche')
    expect(result!.body).toBe('Homélie du dimanche')
    expect(result!.url).toBe('/prier/homelies/homelie-dimanche')
    expect(result!.paroisseSlug).toBe('bethleem')
    expect(result!.extra).toEqual({ pretre: 'Père Jean' })
  })

  it('utilise le transcript comme body si présent', () => {
    const doc = makeHomelie({
      transcript: {
        root: {
          type: 'root',
          children: [
            {
              type: 'paragraph',
              children: [{ type: 'text', text: 'Texte transcrit', version: 1 }],
              version: 1,
            },
          ],
          direction: null,
          format: '',
          indent: 0,
          version: 1,
        },
      },
    })
    const result = homelieToSearchDoc(doc)
    expect(result!.body).toBe('Texte transcrit')
  })
})
