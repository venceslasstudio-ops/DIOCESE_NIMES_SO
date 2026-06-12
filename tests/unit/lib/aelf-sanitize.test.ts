import { describe, it, expect } from 'vitest'
import { sanitizeAelfHtml, sanitizeAelfInline } from '@/lib/aelf/sanitize'

describe('sanitizeAelfHtml', () => {
  it('conserve le balisage liturgique AELF (p, u, span.verse_number)', () => {
    const html = '<p><span class="verse_number">1</span> Bénis le <u>Seigneur</u></p>'
    expect(sanitizeAelfHtml(html)).toBe(html)
  })

  it('strippe les balises dangereuses (script) et les attributs inconnus', () => {
    const out = sanitizeAelfHtml('<p onclick="x()">Texte<script>alert(1)</script></p>')
    expect(out).toBe('<p>Texte</p>')
  })

  it('retire les classes non whitelistées sur span', () => {
    const out = sanitizeAelfHtml('<span class="evil verse_number">2</span>')
    expect(out).toBe('<span class="verse_number">2</span>')
  })
})

describe('sanitizeAelfInline', () => {
  it('strippe le <p> de bloc mais garde le <strong> du refrain psalmique (audit M4)', () => {
    // Forme réelle renvoyée par l'API AELF pour refrain_psalmique
    const refrain =
      '<p><strong>L’amour du Seigneur, sur ceux qui le craignent,<br>est de toujours à toujours.</strong></p>'
    expect(sanitizeAelfInline(refrain)).toBe(
      '<strong>L’amour du Seigneur, sur ceux qui le craignent,<br />est de toujours à toujours.</strong>',
    )
  })

  it('laisse passer un refrain en texte brut tel quel', () => {
    expect(sanitizeAelfInline('Goûtez et voyez comme est bon le Seigneur !')).toBe(
      'Goûtez et voyez comme est bon le Seigneur !',
    )
  })

  it('garde em/br mais strippe div, span, a et tout attribut', () => {
    const out = sanitizeAelfInline(
      '<div><em class="x">Alléluia</em><br><a href="https://e.fr">lien</a><span>fin</span></div>',
    )
    expect(out).toBe('<em>Alléluia</em><br />lienfin')
  })

  it('neutralise les payloads script', () => {
    expect(sanitizeAelfInline('<script>alert(1)</script>R/ Refrain')).toBe('R/ Refrain')
  })

  it('trim les espaces résiduels après strip des blocs', () => {
    expect(sanitizeAelfInline('  <p>R/ Refrain</p>  ')).toBe('R/ Refrain')
  })
})
