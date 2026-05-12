import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { LexicalRenderer } from '../../../../components/cms/lexical-renderer'
import type { LexicalRoot } from '../../../../lib/payload/lexical'

function lexicalRoot(children: unknown[]): LexicalRoot {
  return { root: { type: 'root', children: children as never } } as LexicalRoot
}

describe('LexicalRenderer — anti-XSS', () => {
  it('ne rend pas les nœuds inconnus (default case → null)', () => {
    const tree = lexicalRoot([
      { type: 'unknown-malicious', children: [{ type: 'text', text: 'leak' }] },
      { type: 'script', children: [{ type: 'text', text: 'alert(1)' }] },
    ])
    const { container } = render(<LexicalRenderer content={tree} />)
    expect(container.textContent).not.toContain('leak')
    expect(container.textContent).not.toContain('alert(1)')
    expect(container.querySelector('script')).toBeNull()
  })

  it('neutralise les liens javascript:/data:/vbscript:', () => {
    const malicious = [
      'javascript:alert(1)',
      'data:text/html,<script>x</script>',
      'vbscript:msgbox',
    ]
    for (const url of malicious) {
      const tree = lexicalRoot([
        {
          type: 'link',
          url,
          children: [{ type: 'text', text: 'click' }],
        },
      ])
      const { container, unmount } = render(<LexicalRenderer content={tree} />)
      const anchor = container.querySelector('a')
      expect(anchor?.getAttribute('href')).toBe('#')
      unmount()
    }
  })

  it('ajoute rel="noopener noreferrer ugc" sur les liens', () => {
    const tree = lexicalRoot([
      {
        type: 'link',
        url: 'https://example.com',
        children: [{ type: 'text', text: 'lien' }],
      },
    ])
    const { container } = render(<LexicalRenderer content={tree} />)
    const anchor = container.querySelector('a')
    expect(anchor?.getAttribute('rel')).toContain('noopener')
    expect(anchor?.getAttribute('rel')).toContain('noreferrer')
    expect(anchor?.getAttribute('href')).toBe('https://example.com')
  })

  it("échappe le texte injecté (pas d'innerHTML)", () => {
    const tree = lexicalRoot([
      {
        type: 'paragraph',
        children: [{ type: 'text', text: '<img src=x onerror=alert(1)>' }],
      },
    ])
    const { container } = render(<LexicalRenderer content={tree} />)
    // Le texte est rendu comme texte, pas comme HTML
    expect(container.querySelector('img')).toBeNull()
    expect(container.textContent).toContain('<img src=x onerror=alert(1)>')
  })
})
