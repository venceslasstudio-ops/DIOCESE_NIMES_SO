import { describe, it, expect } from 'vitest'
import { lexicalToText, lexicalToPlainExtrait } from '@/lib/feuille-paroissiale/lexical-to-text'

function makeLexical(...paragraphs: string[]) {
  return {
    root: {
      type: 'root',
      children: paragraphs.map((text) => ({
        type: 'paragraph',
        children: [{ type: 'text', text }],
      })),
      direction: null,
      format: '',
      indent: 0,
      version: 1,
    },
  }
}

describe('lexicalToText', () => {
  it('extrait le texte de plusieurs paragraphes', () => {
    const input = makeLexical('Bonjour', 'Monde')
    expect(lexicalToText(input)).toBe('Bonjour\nMonde')
  })

  it('ignore les liens et images', () => {
    const input = {
      root: {
        type: 'root',
        children: [
          {
            type: 'paragraph',
            children: [
              { type: 'text', text: 'Avant ' },
              { type: 'link', text: 'cliquez', url: 'http://example.com' },
              { type: 'text', text: ' Après' },
            ],
          },
        ],
        direction: null,
        format: '',
        indent: 0,
        version: 1,
      },
    }
    expect(lexicalToText(input)).toBe('Avant  Après')
  })

  it('retourne chaîne vide pour valeur nulle', () => {
    expect(lexicalToText(null)).toBe('')
    expect(lexicalToText(undefined)).toBe('')
    expect(lexicalToText('')).toBe('')
  })
})

describe('lexicalToPlainExtrait', () => {
  it('tronque au maxChars avec ellipse', () => {
    const input = makeLexical('A'.repeat(200))
    expect(lexicalToPlainExtrait(input, 50)).toBe('A'.repeat(50) + '…')
  })

  it('ne tronque pas si sous le seuil', () => {
    const input = makeLexical('Court texte')
    expect(lexicalToPlainExtrait(input, 50)).toBe('Court texte')
  })
})
