import { describe, it, expect } from 'vitest'
import { annonceToSearchDoc } from '../../../../../lib/search/mappers/annonce-to-search-doc'
import type { Annonce } from '../../../../../payload-types'

function makeAnnonce(overrides: Partial<Annonce> = {}): Annonce {
  return {
    id: 1,
    titre: 'Titre test',
    slug: 'titre-test',
    contenu: {
      root: {
        type: 'root',
        children: [
          {
            type: 'paragraph',
            children: [{ type: 'text', text: 'Contenu lexical', version: 1 }],
            version: 1,
          },
        ],
        direction: null,
        format: '',
        indent: 0,
        version: 1,
      },
    },
    paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' } as never,
    categorie: 'annonce',
    statut: 'published',
    publishedAt: '2026-01-15T10:00:00.000Z',
    createdAt: '2026-01-10T10:00:00.000Z',
    updatedAt: '2026-01-15T10:00:00.000Z',
    ...overrides,
  } as Annonce
}

describe('annonceToSearchDoc', () => {
  it('mappe une annonce publiée vers SearchDocument', () => {
    const doc = makeAnnonce()
    const result = annonceToSearchDoc(doc)
    expect(result).not.toBeNull()
    expect(result!.id).toBe('1')
    expect(result!.indexName).toBe('annonces')
    expect(result!.title).toBe('Titre test')
    expect(result!.body).toContain('Contenu lexical')
    expect(result!.url).toBe('/annonces/titre-test')
    expect(result!.paroisseSlug).toBe('bethleem')
    expect(result!.categorie).toBe('annonce')
    expect(result!.publishedAt).toBe(new Date('2026-01-15T10:00:00.000Z').getTime())
    expect(result!.extra).toEqual({ extrait: undefined })
  })

  it('retourne null pour un draft', () => {
    const doc = makeAnnonce({ statut: 'draft' })
    expect(annonceToSearchDoc(doc)).toBeNull()
  })

  it('retourne null pour archived', () => {
    const doc = makeAnnonce({ statut: 'archived' })
    expect(annonceToSearchDoc(doc)).toBeNull()
  })

  it('fallback sur createdAt si publishedAt absent', () => {
    const doc = makeAnnonce({ publishedAt: null })
    const result = annonceToSearchDoc(doc)
    expect(result!.publishedAt).toBe(new Date('2026-01-10T10:00:00.000Z').getTime())
  })

  it('fallback sur id si slug absent', () => {
    const doc = makeAnnonce({ slug: null })
    const result = annonceToSearchDoc(doc)
    expect(result!.url).toBe('/annonces/1')
  })

  it('tronque le body à 5000 caractères', () => {
    const longText = 'x'.repeat(6000)
    const doc = makeAnnonce({
      contenu: {
        root: {
          type: 'root',
          children: [
            {
              type: 'paragraph',
              children: [{ type: 'text', text: longText, version: 1 }],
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
    const result = annonceToSearchDoc(doc)
    expect(result!.body.length).toBeLessThanOrEqual(5000)
  })
})
