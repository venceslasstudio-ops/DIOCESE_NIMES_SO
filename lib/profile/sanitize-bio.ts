import sanitizeHtml from 'sanitize-html'

const BIO_ALLOWED_TAGS = ['b', 'i', 'em', 'strong', 'br', 'p', 'a']
const BIO_ALLOWED_ATTRIBUTES: sanitizeHtml.IOptions['allowedAttributes'] = {
  a: ['href', 'rel', 'target'],
}

/**
 * Sanitize et normalise le texte de bio.
 * Accepte du HTML léger ou du markdown minimal.
 * Retourne du HTML safe.
 */
export function sanitizeBioHtml(input: string | null | undefined): string | null {
  if (!input || typeof input !== 'string') return null
  const trimmed = input.trim()
  if (!trimmed) return null

  const sanitized = sanitizeHtml(trimmed, {
    allowedTags: BIO_ALLOWED_TAGS,
    allowedAttributes: BIO_ALLOWED_ATTRIBUTES,
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href ?? ''
        return {
          tagName,
          attribs: {
            href,
            rel: 'noopener noreferrer ugc',
            target: '_blank',
          },
        }
      },
    },
  })

  return sanitized || null
}

export function sanitizeBio(input: string | null | undefined): string | null {
  if (!input || typeof input !== 'string') return null

  const trimmed = input.trim()
  if (!trimmed) return null

  // Étape 1 : markdown léger → HTML
  let html = trimmed
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>')

  // Encadrer dans <p> si ce n'est pas déjà fait
  if (!html.startsWith('<p>')) {
    html = `<p>${html}</p>`
  }

  // Étape 2 : sanitize-html
  const sanitized = sanitizeHtml(html, {
    allowedTags: BIO_ALLOWED_TAGS,
    allowedAttributes: BIO_ALLOWED_ATTRIBUTES,
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href ?? ''
        // Forcer rel et target sur tous les liens
        return {
          tagName,
          attribs: {
            href,
            rel: 'noopener noreferrer ugc',
            target: '_blank',
          },
        }
      },
    },
  })

  // Post-traitement : supprimer les <p></p> vides
  const cleaned = sanitized.replace(/<p>\s*<\/p>/g, '').trim()

  return cleaned || null
}
