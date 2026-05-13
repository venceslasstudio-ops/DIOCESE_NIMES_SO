import sanitizeHtml from 'sanitize-html'
import { serializeLexicalToHtml, type LexicalRoot } from '../payload/lexical'

const WP_ALLOWED_TAGS = [
  'p',
  'h2',
  'h3',
  'h4',
  'ul',
  'ol',
  'li',
  'blockquote',
  'strong',
  'em',
  'a',
  'br',
  'img',
]
const WP_ALLOWED_ATTR = {
  a: ['href', 'rel', 'target'],
  img: ['src', 'alt', 'loading'],
}

export function lexicalToWpHtml(content: LexicalRoot): string {
  const raw = serializeLexicalToHtml(content)
  if (!raw) return ''

  return sanitizeHtml(raw, {
    allowedTags: WP_ALLOWED_TAGS,
    allowedAttributes: WP_ALLOWED_ATTR,
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, rel: 'nofollow noopener', target: '_blank' },
      }),
    },
  })
}
