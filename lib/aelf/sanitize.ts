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
