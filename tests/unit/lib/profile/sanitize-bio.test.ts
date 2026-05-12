import { describe, it, expect } from 'vitest'
import { sanitizeBio } from '@/lib/profile/sanitize-bio'

describe('sanitizeBio', () => {
  it('returns null for empty/null/undefined', () => {
    expect(sanitizeBio(null)).toBeNull()
    expect(sanitizeBio(undefined)).toBeNull()
    expect(sanitizeBio('')).toBeNull()
    expect(sanitizeBio('   ')).toBeNull()
  })

  it('wraps plain text in <p>', () => {
    const out = sanitizeBio('Bonjour')
    expect(out).toBe('<p>Bonjour</p>')
  })

  it('converts **bold** to <strong>', () => {
    const out = sanitizeBio('**gras**')
    expect(out).toContain('<strong>gras</strong>')
  })

  it('converts *italic* to <em>', () => {
    const out = sanitizeBio('*italique*')
    expect(out).toContain('<em>italique</em>')
  })

  it('converts [text](url) to <a> with rel/target', () => {
    const out = sanitizeBio('[lien](https://example.com)')
    expect(out).toContain('<a')
    expect(out).toContain('href="https://example.com"')
    expect(out).toContain('rel="noopener noreferrer ugc"')
    expect(out).toContain('target="_blank"')
  })

  it('converts double newline to </p><p>', () => {
    const out = sanitizeBio('A\n\nB')
    expect(out).toBe('<p>A</p><p>B</p>')
  })

  it('converts single newline to <br>', () => {
    const out = sanitizeBio('A\nB')
    expect(out).toMatch(/<p>A<br\s*\/?>B<\/p>/)
  })

  it('strips script tags (XSS)', () => {
    const out = sanitizeBio('<script>alert(1)</script>hello')
    expect(out).not.toContain('<script>')
    expect(out).toContain('hello')
  })

  it('strips onerror attributes (XSS)', () => {
    const out = sanitizeBio('<img src=x onerror=alert(1)>yo')
    expect(out).not.toContain('onerror')
    expect(out).toContain('yo')
  })

  it('allows allowed tags b/i/em/strong/br/p/a', () => {
    const out = sanitizeBio('<b>bold</b> <i>italic</i>')
    expect(out).toContain('<b>bold</b>')
    expect(out).toContain('<i>italic</i>')
  })

  it('removes empty <p></p>', () => {
    const out = sanitizeBio('\n\n')
    expect(out).toBeNull()
  })
})
