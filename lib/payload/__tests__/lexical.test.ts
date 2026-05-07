import { describe, it, expect } from 'vitest'
import { extractPlainText, truncate, serializeLexicalToHtml, type LexicalRoot } from '../lexical'

const makeRoot = (children: unknown[]): LexicalRoot => ({
  root: { type: 'root', children: children as never },
})

describe('extractPlainText', () => {
  it('extrait le texte brut des paragraphes', () => {
    const content = makeRoot([
      { type: 'paragraph', children: [{ type: 'text', text: 'Hello world' }] },
    ])
    expect(extractPlainText(content)).toBe('Hello world')
  })

  it('concatène les headings avec espace', () => {
    const content = makeRoot([
      { type: 'heading', tag: 'h2', children: [{ type: 'text', text: 'Titre' }] },
      { type: 'paragraph', children: [{ type: 'text', text: 'Corps' }] },
    ])
    const text = extractPlainText(content)
    expect(text).toContain('Titre')
    expect(text).toContain('Corps')
  })

  it('retourne "" pour un contenu null', () => {
    expect(extractPlainText(null)).toBe('')
  })

  it('retourne "" pour un contenu undefined', () => {
    expect(extractPlainText(undefined)).toBe('')
  })

  it('gère les linebreaks comme espaces', () => {
    const content = makeRoot([
      {
        type: 'paragraph',
        children: [
          { type: 'text', text: 'Ligne1' },
          { type: 'linebreak' },
          { type: 'text', text: 'Ligne2' },
        ],
      },
    ])
    const text = extractPlainText(content)
    expect(text).toContain('Ligne1')
    expect(text).toContain('Ligne2')
  })

  it('nettoie les espaces multiples', () => {
    const content = makeRoot([
      { type: 'paragraph', children: [{ type: 'text', text: '  spaced  ' }] },
    ])
    const text = extractPlainText(content)
    expect(text).not.toMatch(/\s{2,}/)
  })
})

describe('truncate', () => {
  it('retourne le texte tel quel si ≤ max', () => {
    expect(truncate('Bonjour', 20)).toBe('Bonjour')
  })

  it('coupe sur fin de mot si possible', () => {
    const result = truncate('Bonjour le monde', 12)
    expect(result).toBe('Bonjour le…')
  })

  it("coupe au max si pas d'espace disponible après 60%", () => {
    const result = truncate('Superlongmotquinecoupe', 10)
    expect(result.endsWith('…')).toBe(true)
    expect(result.length).toBeLessThanOrEqual(11)
  })

  it('retourne "…" pour max ≤ 0', () => {
    expect(truncate('Texte', 0)).toBe('…')
  })

  it("ne laisse pas d'espace trailing avant …", () => {
    const result = truncate('Hello world from here', 11)
    expect(result).not.toMatch(/ …$/)
  })
})

describe('serializeLexicalToHtml', () => {
  it('retourne "" pour contenu null', () => {
    expect(serializeLexicalToHtml(null)).toBe('')
  })

  it('sérialise un paragraphe simple', () => {
    const content = makeRoot([{ type: 'paragraph', children: [{ type: 'text', text: 'Hello' }] }])
    const html = serializeLexicalToHtml(content)
    expect(html).toContain('<p>')
    expect(html).toContain('Hello')
  })

  it('sérialise un heading', () => {
    const content = makeRoot([
      { type: 'heading', tag: 'h2', children: [{ type: 'text', text: 'Titre' }] },
    ])
    const html = serializeLexicalToHtml(content)
    expect(html).toContain('<h2>')
    expect(html).toContain('Titre')
  })

  it('échappe les caractères HTML dangereux dans le texte', () => {
    const content = makeRoot([
      { type: 'paragraph', children: [{ type: 'text', text: '<script>alert(1)</script>' }] },
    ])
    const html = serializeLexicalToHtml(content)
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;')
  })

  it('sérialise le texte gras (format bold)', () => {
    const content = makeRoot([
      { type: 'paragraph', children: [{ type: 'text', text: 'Bold', format: 1 }] },
    ])
    const html = serializeLexicalToHtml(content)
    expect(html).toContain('<strong>')
  })
})
