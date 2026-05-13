import { describe, it, expect } from 'vitest'
import { evenementToSearchDoc } from '../../../../../lib/search/mappers/evenement-to-search-doc'
import type { Evenement } from '../../../../../payload-types'

function makeEvenement(overrides: Partial<Evenement> = {}): Evenement {
  return {
    id: 1,
    titre: 'Kermesse paroissiale',
    slug: 'kermesse-paroissiale',
    dateDebut: '2026-06-15T14:00:00.000Z',
    paroisses: [{ id: 1, slug: 'bethleem', nom: 'Bethléem' } as never],
    categorie: 'kermesse',
    statut: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  } as Evenement
}

describe('evenementToSearchDoc', () => {
  it('mappe un événement publié', () => {
    const doc = makeEvenement()
    const result = evenementToSearchDoc(doc)
    expect(result).not.toBeNull()
    expect(result!.id).toBe('1')
    expect(result!.indexName).toBe('evenements')
    expect(result!.title).toBe('Kermesse paroissiale')
    expect(result!.url).toBe('/communaute/calendrier/kermesse-paroissiale')
    expect(result!.paroisseSlug).toBe('bethleem')
    expect(result!.categorie).toBe('kermesse')
  })

  it('retourne null pour un draft', () => {
    const doc = makeEvenement({ statut: 'draft' })
    expect(evenementToSearchDoc(doc)).toBeNull()
  })

  it('retourne null pour annulé', () => {
    const doc = makeEvenement({ statut: 'annule' })
    expect(evenementToSearchDoc(doc)).toBeNull()
  })

  it('utilise description comme body si présente', () => {
    const doc = makeEvenement({
      description: {
        root: {
          type: 'root',
          children: [
            {
              type: 'paragraph',
              children: [{ type: 'text', text: 'Grande kermesse', version: 1 }],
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
    const result = evenementToSearchDoc(doc)
    expect(result!.body).toBe('Grande kermesse')
  })
})
