import { describe, it, expect } from 'vitest'

import { textToLexical } from '../../../../lib/lexical/text-to-lexical'
import type { LexicalParagraph } from '../../../../lib/lexical/text-to-lexical'

function getParagraphs(doc: ReturnType<typeof textToLexical>): LexicalParagraph[] {
  return (doc.root as { children: LexicalParagraph[] }).children
}

function firstText(p: LexicalParagraph | undefined): string | undefined {
  const node = p?.children[0]
  return node?.type === 'text' ? node.text : undefined
}

describe('textToLexical', () => {
  it('convertit un texte simple en un paragraphe avec un text node', () => {
    const doc = textToLexical('Bonjour à tous.')
    const paragraphs = getParagraphs(doc)

    expect(doc.root.type).toBe('root')
    expect(paragraphs).toHaveLength(1)
    expect(paragraphs[0]?.type).toBe('paragraph')
    expect(paragraphs[0]?.children).toEqual([
      {
        type: 'text',
        text: 'Bonjour à tous.',
        format: 0,
        detail: 0,
        mode: 'normal',
        style: '',
        version: 1,
      },
    ])
  })

  it('sépare les blocs vides (double saut de ligne) en paragraphes distincts', () => {
    const doc = textToLexical('Premier paragraphe.\n\nDeuxième paragraphe.\n\n\nTroisième.')
    const paragraphs = getParagraphs(doc)

    expect(paragraphs).toHaveLength(3)
    expect(paragraphs.map((p) => firstText(p))).toEqual([
      'Premier paragraphe.',
      'Deuxième paragraphe.',
      'Troisième.',
    ])
  })

  it('convertit les sauts de ligne simples en linebreak dans le même paragraphe', () => {
    const doc = textToLexical('Ligne 1\nLigne 2')
    const paragraphs = getParagraphs(doc)

    expect(paragraphs).toHaveLength(1)
    expect(paragraphs[0]?.children.map((n) => n.type)).toEqual(['text', 'linebreak', 'text'])
  })

  it('normalise les fins de ligne CRLF', () => {
    const doc = textToLexical('Para A.\r\n\r\nPara B.')
    const paragraphs = getParagraphs(doc)

    expect(paragraphs).toHaveLength(2)
    expect(firstText(paragraphs[1])).toBe('Para B.')
  })

  it('texte vide → un paragraphe vide (état Lexical valide)', () => {
    const doc = textToLexical('')
    const paragraphs = getParagraphs(doc)

    expect(paragraphs).toHaveLength(1)
    expect(paragraphs[0]?.type).toBe('paragraph')
  })

  it('trim les espaces autour des paragraphes et ignore les blocs blancs', () => {
    const doc = textToLexical('  Texte entouré.  \n\n   \n\nFin.')
    const paragraphs = getParagraphs(doc)

    expect(paragraphs).toHaveLength(2)
    expect(firstText(paragraphs[0])).toBe('Texte entouré.')
    expect(firstText(paragraphs[1])).toBe('Fin.')
  })
})
