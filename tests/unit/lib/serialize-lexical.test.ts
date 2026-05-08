import { describe, it, expect } from 'vitest'
import {
  extractPlainText,
  serializeLexicalToText,
  truncate,
  type LexicalNode,
  type LexicalRoot,
} from '../../../lib/payload/lexical'

// Helpers to build minimal Lexical JSON structures
function makeRoot(...children: LexicalNode[]): LexicalRoot {
  return { root: { type: 'root', children } }
}

function paragraph(...children: LexicalNode[]): LexicalNode {
  return { type: 'paragraph', children }
}

function text(t: string, format = 0): LexicalNode {
  return { type: 'text', text: t, format }
}

function heading(tag: string, ...children: LexicalNode[]): LexicalNode {
  return { type: 'heading', tag, children }
}

function list(listType: 'bullet' | 'number', ...items: LexicalNode[]): LexicalNode {
  return { type: 'list', listType, children: items }
}

function listitem(...children: LexicalNode[]): LexicalNode {
  return { type: 'listitem', children }
}

function quote(...children: LexicalNode[]): LexicalNode {
  return { type: 'quote', children }
}

function upload(): LexicalNode {
  return { type: 'upload', children: [] }
}

describe('extractPlainText', () => {
  it("extrait le texte d'un paragraphe simple", () => {
    const root = makeRoot(paragraph(text('Bonjour la paroisse')))
    expect(extractPlainText(root)).toBe('Bonjour la paroisse')
  })

  it('extrait le texte de plusieurs paragraphes', () => {
    const root = makeRoot(
      paragraph(text('Premier paragraphe')),
      paragraph(text('Deuxième paragraphe')),
    )
    expect(extractPlainText(root)).toBe('Premier paragraphe Deuxième paragraphe')
  })

  it("extrait le texte d'un titre (heading)", () => {
    const root = makeRoot(heading('h2', text('Titre de section')))
    expect(extractPlainText(root)).toBe('Titre de section')
  })

  it("extrait le texte d'une liste non-ordonnée", () => {
    const root = makeRoot(list('bullet', listitem(text('Item 1')), listitem(text('Item 2'))))
    expect(extractPlainText(root)).toContain('Item 1')
    expect(extractPlainText(root)).toContain('Item 2')
  })

  it("extrait le texte d'une citation", () => {
    const root = makeRoot(quote(text('Une citation importante')))
    expect(extractPlainText(root)).toContain('Une citation importante')
  })

  it('retourne vide pour un nœud upload sans texte', () => {
    const root = makeRoot(paragraph(upload()))
    expect(extractPlainText(root)).toBe('')
  })

  it('retourne vide pour null', () => {
    expect(extractPlainText(null)).toBe('')
  })

  it('retourne vide pour undefined', () => {
    expect(extractPlainText(undefined)).toBe('')
  })

  it('normalise les espaces multiples en un seul espace', () => {
    const root = makeRoot(paragraph(text('  Texte   avec    espaces  ')))
    expect(extractPlainText(root)).toBe('Texte avec espaces')
  })
})

describe('truncate', () => {
  it('ne tronque pas si le texte est plus court que max', () => {
    expect(truncate('Bonjour', 20)).toBe('Bonjour')
  })

  it('tronque au dernier espace sans couper un mot', () => {
    const result = truncate('Un texte assez long pour être tronqué', 20)
    expect(result).toMatch(/…$/)
    // Tronqué à "Un texte assez long" (19 chars) + '…' → coupe propre entre mots
    const withoutEllipsis = result.slice(0, -1)
    expect(withoutEllipsis).toBe('Un texte assez long')
  })

  it('retourne … si max est 0', () => {
    expect(truncate('Bonjour', 0)).toBe('…')
  })

  it('retourne le texte tel quel si longueur exacte', () => {
    const t = 'Texte court'
    expect(truncate(t, t.length)).toBe(t)
  })
})

describe('serializeLexicalToText', () => {
  it('retourne le texte brut sous 300 caractères', () => {
    const root = makeRoot(paragraph(text('Messe dominicale ce dimanche à 10h.')))
    const result = serializeLexicalToText(root)
    expect(result).toBe('Messe dominicale ce dimanche à 10h.')
  })

  it('tronque à 300 caractères sans couper un mot', () => {
    const longText = 'mot '.repeat(100) // 400 caractères
    const root = makeRoot(paragraph(text(longText.trim())))
    const result = serializeLexicalToText(root, 300)
    expect(result).toMatch(/…$/)
    expect(result.length).toBeLessThanOrEqual(305) // tolérance pour l'ellipse
  })

  it('tronque avec maxLength custom', () => {
    const root = makeRoot(paragraph(text('Un texte court mais significatif')))
    const result = serializeLexicalToText(root, 10)
    expect(result.length).toBeLessThanOrEqual(15)
    expect(result).toMatch(/…$/)
  })

  it('retourne vide pour contenu null', () => {
    expect(serializeLexicalToText(null)).toBe('')
  })

  it('coupe proprement en dernier espace (pas de mot coupé)', () => {
    const root = makeRoot(paragraph(text('Bonjour monde paroissial catholique')))
    const result = serializeLexicalToText(root, 20)
    expect(result).toMatch(/…$/)
    // Coupe au dernier espace avant 20 chars → "Bonjour monde" (13 chars + '…')
    expect(result).toBe('Bonjour monde…')
  })

  it('gère un contenu Lexical mixte (heading + list + quote)', () => {
    const root = makeRoot(
      heading('h2', text('Assemblée paroissiale')),
      paragraph(text('Venez nombreux.')),
      list('bullet', listitem(text('Ordre du jour 1')), listitem(text('Ordre du jour 2'))),
      quote(text('Citation du prêtre')),
    )
    const result = serializeLexicalToText(root)
    expect(result).toContain('Assemblée paroissiale')
    expect(result).toContain('Venez nombreux')
    expect(result).toContain('Ordre du jour 1')
    expect(result).toContain('Citation du prêtre')
  })
})
