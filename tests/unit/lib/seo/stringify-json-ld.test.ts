import { describe, it, expect } from 'vitest'
import { stringifyJsonLd } from '../../../../lib/seo/stringify-json-ld'

describe('stringifyJsonLd', () => {
  it('sérialise un objet simple', () => {
    const out = stringifyJsonLd({ '@type': 'Organization', name: 'Test' })
    expect(out).toBe('{"@type":"Organization","name":"Test"}')
  })

  it('échappe </script> pour éviter XSS', () => {
    const out = stringifyJsonLd({ name: '</script><script>alert(1)</script>' })
    expect(out).not.toContain('</script>')
    expect(out).toContain('\\u003C/script\\u003E')
  })

  it('échappe <!-- pour éviter les commentaires HTML', () => {
    const out = stringifyJsonLd({ name: '<!-- commentaire -->' })
    expect(out).not.toContain('<!--')
    expect(out).toContain('\\u003C!--')
  })

  it('supprime les caractères LS et PS', () => {
    const out = stringifyJsonLd({ name: 'foo\u2028bar\u2029baz' })
    expect(out).not.toContain('\u2028')
    expect(out).not.toContain('\u2029')
    expect(out).toContain('foobarbaz')
  })

  it('produit du JSON valide après échappement', () => {
    const payload = { name: '</script>', desc: '<!-- x -->', extra: '\u2028' }
    const out = stringifyJsonLd(payload)
    const parsed = JSON.parse(out)
    expect(parsed.name).toBe('</script>')
    expect(parsed.desc).toBe('<!-- x -->')
    expect(parsed.extra).toBe('')
  })
})
