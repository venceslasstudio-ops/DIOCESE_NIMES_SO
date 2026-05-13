import { describe, it, expect } from 'vitest'

import { homelieToWpInput } from '../../../../../lib/wp-sync/mappers/homelie-to-wp'
import type { Homelie } from '../../../../../payload-types'
import type { LexicalRoot } from '../../../../../lib/payload/lexical'

function makeLexical(text: string): LexicalRoot {
  return {
    root: {
      type: 'root',
      children: [{ type: 'paragraph', children: [{ type: 'text', text }] }],
    },
  }
}

describe('homelieToWpInput', () => {
  it('mappe une homélie complète vers WpPostInput', () => {
    const doc = {
      id: 'h-1',
      titre: 'Homélie du 4e dimanche de Pâques',
      slug: 'paques-4',
      transcript: makeLexical('Frères et sœurs, le bon pasteur…'),
      pretre: 'Père Jean Dupont',
      paroisse: { slug: 'caissargues' },
    } as unknown as Homelie

    const input = homelieToWpInput(doc, 'https://nimes-sud.example')

    expect(input.title).toBe('Homélie du 4e dimanche de Pâques')
    expect(input.slug).toBe('paques-4')
    expect(input.content).toContain('Frères et sœurs')
    expect(input.content).toContain('Article original sur la plateforme paroissiale')
    expect(input.canonicalSource).toBe('https://nimes-sud.example/homelies/paques-4')
    expect(input.sourceType).toBe('homelie')
    expect(input.sourceParoisseSlug).toBe('caissargues')
    expect(input.authorName).toBe('Père Jean Dupont')
    expect(input.tags).toContain('homelie')
    expect(input.categories).toContain('paroisses-nimes-sud')
  })

  it("utilise l'ID comme fallback de slug et paroisse vide si absente", () => {
    const doc = {
      id: 'h-99',
      titre: 'Sans slug',
      transcript: makeLexical('Texte.'),
      pretre: 'Père Anonyme',
      paroisse: null,
    } as unknown as Homelie

    const input = homelieToWpInput(doc, 'https://nimes-sud.example')
    expect(input.canonicalSource).toBe('https://nimes-sud.example/homelies/h-99')
    expect(input.sourceParoisseSlug).toBe('')
  })
})
