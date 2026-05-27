// Helpers Lexical : sérialisation HTML (sanitized), extraction texte, troncature.
// Le richtext Payload est un arbre `SerializedEditorState` (root + children).
// On reste ici sur un rendu HTML basique — suffisant pour extraits, SEO, feed.
// Pour des rendus plus riches (composants React custom), passer par Payload's
// LexicalRenderer côté composant — pas dans ce helper.

import sanitizeHtml from 'sanitize-html'

export interface LexicalNode {
  type?: string
  tag?: string
  text?: string
  format?: number | string
  url?: string
  listType?: 'bullet' | 'number' | 'check'
  children?: LexicalNode[]
  [k: string]: unknown
}

export type LexicalRoot = { root: LexicalNode } | null | undefined

const escape = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const HEADING_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'])

const FORMAT_BOLD = 1
const FORMAT_ITALIC = 1 << 1
const FORMAT_UNDERLINE = 1 << 3

const renderText = (node: LexicalNode): string => {
  const text = escape(node.text ?? '')
  const f = typeof node.format === 'number' ? node.format : 0
  let out = text
  if (f & FORMAT_BOLD) out = `<strong>${out}</strong>`
  if (f & FORMAT_ITALIC) out = `<em>${out}</em>`
  if (f & FORMAT_UNDERLINE) out = `<u>${out}</u>`
  return out
}

const renderChildren = (children: LexicalNode[] | undefined): string =>
  (children ?? []).map(renderNode).join('')

const renderNode = (node: LexicalNode): string => {
  switch (node.type) {
    case 'text':
      return renderText(node)
    case 'linebreak':
      return '<br />'
    case 'paragraph':
      return `<p>${renderChildren(node.children)}</p>`
    case 'heading': {
      const tag = typeof node.tag === 'string' && HEADING_TAGS.has(node.tag) ? node.tag : 'h2'
      return `<${tag}>${renderChildren(node.children)}</${tag}>`
    }
    case 'list': {
      const tag = node.listType === 'number' ? 'ol' : 'ul'
      return `<${tag}>${renderChildren(node.children)}</${tag}>`
    }
    case 'listitem':
      return `<li>${renderChildren(node.children)}</li>`
    case 'quote':
      return `<blockquote>${renderChildren(node.children)}</blockquote>`
    case 'link': {
      const href = typeof node.url === 'string' ? escape(node.url) : '#'
      return `<a href="${href}" rel="noopener noreferrer">${renderChildren(node.children)}</a>`
    }
    default:
      return renderChildren(node.children)
  }
}

// Sanitization via sanitize-html (parser htmlparser2 interne) — équivalent
// fonctionnel de DOMPurify { USE_PROFILES: { html: true } } sans le coût
// de JSDOM (≈ 5 MiB bundle). Cf. lib/annonces/lexical-sanitize.ts.
const HTML_PROFILE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: sanitizeHtml.defaults.allowedTags,
  allowedAttributes: sanitizeHtml.defaults.allowedAttributes,
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowProtocolRelative: false,
}

export function serializeLexicalToHtml(content: LexicalRoot): string {
  if (!content?.root.children) return ''
  const raw = renderChildren(content.root.children)
  return sanitizeHtml(raw, HTML_PROFILE_OPTIONS)
}

export function extractPlainText(content: LexicalRoot): string {
  if (!content?.root.children) return ''
  const walk = (nodes: LexicalNode[] | undefined): string =>
    (nodes ?? [])
      .map((n) => {
        if (n.type === 'text') return n.text ?? ''
        if (n.type === 'linebreak') return ' '
        const inner = walk(n.children)
        if (n.type === 'paragraph' || n.type === 'heading' || n.type === 'listitem') {
          return inner + ' '
        }
        return inner
      })
      .join('')
  return walk(content.root.children).replace(/\s+/g, ' ').trim()
}

export function truncate(text: string, max: number): string {
  if (max <= 0) return '…'
  if (text.length <= max) return text
  const sliced = text.slice(0, max)
  const lastSpace = sliced.lastIndexOf(' ')
  const cut = lastSpace > max * 0.6 ? sliced.slice(0, lastSpace) : sliced
  return `${cut.trimEnd()}…`
}

export function serializeLexicalToText(content: LexicalRoot, maxLength = 300): string {
  const text = extractPlainText(content)
  if (text.length <= maxLength) return text
  const cut = text.lastIndexOf(' ', maxLength)
  return text.slice(0, cut > 0 ? cut : maxLength) + '…'
}
