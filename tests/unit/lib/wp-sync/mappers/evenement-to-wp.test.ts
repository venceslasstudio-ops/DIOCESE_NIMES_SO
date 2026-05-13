import { describe, it, expect } from 'vitest'

import { evenementToWpInput } from '../../../../../lib/wp-sync/mappers/evenement-to-wp'
import type { Evenement } from '../../../../../payload-types'
import type { LexicalRoot } from '../../../../../lib/payload/lexical'

function makeLexical(text: string): LexicalRoot {
  return {
    root: {
      type: 'root',
      children: [{ type: 'paragraph', children: [{ type: 'text', text }] }],
    },
  }
}

describe('evenementToWpInput', () => {
  it('mappe un événement complet avec dates et lien canonique', () => {
    const start = new Date('2026-05-20T18:30:00Z')
    const end = new Date('2026-05-20T20:00:00Z')
    const doc = {
      id: '42',
      titre: 'Veillée de prière',
      slug: 'veillee-priere',
      description: makeLexical('Venez prier ensemble.'),
      dateDebut: start.toISOString(),
      dateFin: end.toISOString(),
    } as unknown as Evenement

    const input = evenementToWpInput(doc, 'https://nimes-sud.example')

    expect(input.title).toBe('Veillée de prière')
    expect(input.slug).toBe('veillee-priere')
    expect(input.content).toContain('Venez prier ensemble')
    expect(input.content).toContain('Article original sur la plateforme paroissiale')
    expect(input.canonicalSource).toBe('https://nimes-sud.example/agenda/veillee-priere')
    expect(input.sourceType).toBe('evenement')
    expect(input.categories).toContain('paroisses-nimes-sud')
    expect(input.tags).toContain('evenement')
    expect(input.eventDates?.start).toEqual(start)
    expect(input.eventDates?.end).toEqual(end)
  })

  it('omet eventDates si dateDebut absent', () => {
    const doc = {
      id: '7',
      titre: 'Annonce sans date',
      description: makeLexical('Texte.'),
    } as unknown as Evenement

    const input = evenementToWpInput(doc, 'https://nimes-sud.example')
    expect(input.eventDates).toBeUndefined()
    expect(input.canonicalSource).toBe('https://nimes-sud.example/agenda/7')
  })

  it("le lien canonique inclut un rel='nofollow noopener'", () => {
    const doc = {
      id: '99',
      titre: 'X',
      slug: 'x',
      description: makeLexical('Y'),
      dateDebut: new Date().toISOString(),
    } as unknown as Evenement

    const input = evenementToWpInput(doc, 'https://nimes-sud.example')
    expect(input.content).toContain('rel="nofollow noopener"')
    expect(input.content).toContain('target="_blank"')
  })
})
