import sanitizeHtml from 'sanitize-html'

/**
 * Sanitisation du HTML AELF (lectures, psaumes, offices).
 * `u` et `span.verse_number` font partie du balisage liturgique AELF
 * (syllabes accentuées de psalmodie, numéros de versets) — stylés par
 * .lecture-prose dans globals.css.
 */
export function sanitizeAelfHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'span', 'div', 'u'],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
      span: ['class'],
    },
    allowedClasses: {
      span: ['verse_number'],
    },
  })
}

/**
 * Sanitisation inline pour les fragments AELF rendus DANS un élément de texte
 * existant (ex. refrain psalmique dans un <p>). L'API renvoie parfois du HTML
 * (`<p><strong>…</strong></p>`) : on ne garde que la mise en forme inline
 * (strong/em/br) et on strippe les balises de bloc, sinon le HTML s'affiche
 * littéralement (audit M4).
 */
export function sanitizeAelfInline(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ['strong', 'em', 'br'],
    allowedAttributes: {},
  }).trim()
}
