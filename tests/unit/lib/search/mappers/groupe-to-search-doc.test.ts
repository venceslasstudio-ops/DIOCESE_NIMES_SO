import { describe, it, expect } from 'vitest'
import { groupeToSearchDoc } from '../../../../../lib/search/mappers/groupe-to-search-doc'
import type { Groupe } from '../../../../../payload-types'

function makeGroupe(overrides: Partial<Groupe> = {}): Groupe {
  return {
    id: 1,
    nom: 'Chorale Bethléem',
    slug: 'chorale-bethleem',
    paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' } as never,
    categorieGroupe: 'chorale',
    responsable: { nom: 'Marie Dupont' },
    statut: 'published',
    actif: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  } as Groupe
}

describe('groupeToSearchDoc', () => {
  it('mappe un groupe publié', () => {
    const doc = makeGroupe()
    const result = groupeToSearchDoc(doc)
    expect(result).not.toBeNull()
    expect(result!.id).toBe('1')
    expect(result!.indexName).toBe('groupes')
    expect(result!.title).toBe('Chorale Bethléem')
    expect(result!.body).toBe('Chorale Bethléem')
    expect(result!.url).toBe('/communaute/groupes/chorale-bethleem')
    expect(result!.paroisseSlug).toBe('bethleem')
    expect(result!.categorie).toBe('chorale')
    expect(result!.extra).toEqual({ actif: true })
  })

  it('retourne null pour un draft', () => {
    const doc = makeGroupe({ statut: 'draft' })
    expect(groupeToSearchDoc(doc)).toBeNull()
  })

  it('utilise description comme body si présente', () => {
    const doc = makeGroupe({
      description: {
        root: {
          type: 'root',
          children: [
            {
              type: 'paragraph',
              children: [{ type: 'text', text: 'Chantons ensemble', version: 1 }],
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
    const result = groupeToSearchDoc(doc)
    expect(result!.body).toBe('Chantons ensemble')
  })
})
