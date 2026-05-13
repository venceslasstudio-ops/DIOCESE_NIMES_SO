import { describe, it, expect } from 'vitest'
import { lexicalToWpHtml } from '../../../../lib/lexical/to-html'
import type { LexicalNode, LexicalRoot } from '../../../../lib/payload/lexical'

function makeRoot(...children: LexicalNode[]): LexicalRoot {
  return { root: { type: 'root', children } }
}

function paragraph(...children: LexicalNode[]): LexicalNode {
  return { type: 'paragraph', children }
}

function text(t: string, format = 0): LexicalNode {
  return { type: 'text', text: t, format }
}

function link(url: string, ...children: LexicalNode[]): LexicalNode {
  return { type: 'link', url, children }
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

describe('lexicalToWpHtml', () => {
  it('rend un paragraphe simple', () => {
    const root = makeRoot(paragraph(text('Bonjour')))
    expect(lexicalToWpHtml(root)).toBe('<p>Bonjour</p>')
  })

  it('applique strong et em', () => {
    const root = makeRoot(paragraph(text('gras', 1), text(' et ', 0), text('italique', 2)))
    const html = lexicalToWpHtml(root)
    expect(html).toContain('<strong>gras</strong>')
    expect(html).toContain('<em>italique</em>')
  })

  it('ajoute rel nofollow noopener aux liens', () => {
    const root = makeRoot(paragraph(link('https://example.com', text('lien'))))
    const html = lexicalToWpHtml(root)
    expect(html).toContain('rel="nofollow noopener"')
    expect(html).toContain('target="_blank"')
  })

  it('strip les balises script', () => {
    const root = makeRoot(
      paragraph(text('Avant')),
      { type: 'html', html: '<script>alert(1)</script>' } as LexicalNode,
      paragraph(text('Après')),
    )
    const html = lexicalToWpHtml(root)
    expect(html).not.toContain('<script>')
    expect(html).toContain('<p>Avant</p>')
    expect(html).toContain('<p>Après</p>')
  })

  it('strip les balises iframe', () => {
    const root = makeRoot({ type: 'html', html: '<iframe src="evil"></iframe>' } as LexicalNode)
    const html = lexicalToWpHtml(root)
    expect(html).not.toContain('<iframe')
  })

  it('gère les headings', () => {
    const root = makeRoot(heading('h2', text('Titre')))
    expect(lexicalToWpHtml(root)).toContain('<h2>Titre</h2>')
  })

  it('gère les listes', () => {
    const root = makeRoot(list('bullet', listitem(text('A')), listitem(text('B'))))
    const html = lexicalToWpHtml(root)
    expect(html).toContain('<ul>')
    expect(html).toContain('<li>A</li>')
    expect(html).toContain('</ul>')
  })

  it('retourne vide pour null', () => {
    expect(lexicalToWpHtml(null)).toBe('')
  })

  it('gère les blockquote', () => {
    const root = makeRoot(quote(text('Citation')))
    expect(lexicalToWpHtml(root)).toContain('<blockquote>Citation</blockquote>')
  })
})
