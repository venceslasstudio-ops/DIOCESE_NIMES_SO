import { describe, it, expect } from 'vitest'
import { annonceToWpInput } from '../../../../../lib/wp-sync/mappers/annonce-to-wp'
import type { Annonce } from '../../../../../payload-types'
import type { LexicalRoot } from '../../../../../lib/payload/lexical'

function makeLexical(text: string): LexicalRoot {
  return {
    root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', text }] }] },
  }
}

describe('annonceToWpInput', () => {
  it('mappe une annonce vers WpPostInput', () => {
    const doc = {
      id: '1',
      titre: 'Messe dominicale',
      slug: 'messe-dominicale',
      contenu: makeLexical('Venez nombreux !'),
      paroisse: { slug: 'bethleem' },
    } as unknown as Annonce

    const input = annonceToWpInput(doc, 'https://site.fr')

    expect(input.title).toBe('Messe dominicale')
    expect(input.slug).toBe('messe-dominicale')
    expect(input.content).toContain('Venez nombreux')
    expect(input.content).toContain('Article original sur la plateforme paroissiale')
    expect(input.canonicalSource).toBe('https://site.fr/annonces/messe-dominicale')
    expect(input.sourceType).toBe('annonce')
    expect(input.sourceParoisseSlug).toBe('bethleem')
    expect(input.categories).toContain('paroisses-nimes-sud')
    expect(input.tags).toContain('annonce')
  })

  it("utilise l'ID comme fallback si pas de slug", () => {
    const doc = {
      id: '42',
      titre: 'Test',
      contenu: makeLexical('Contenu'),
      paroisse: null,
    } as unknown as Annonce

    const input = annonceToWpInput(doc, 'https://site.fr')
    expect(input.canonicalSource).toBe('https://site.fr/annonces/42')
  })
})
