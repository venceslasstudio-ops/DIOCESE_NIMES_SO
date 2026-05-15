// Sanitization Lexical stricte pour la page de détail annonce.
// Contenu vient de Payload (trusted), mais on applique quand même DOMPurify
// pour se défendre contre une injection potentielle dans la DB.

import DOMPurify from 'dompurify'
import { JSDOM } from 'jsdom'
import type { LexicalRoot, LexicalNode } from '../payload/lexical'

const ALLOWED_TAGS = [
  'h2',
  'h3',
  'h4',
  'p',
  'br',
  'ul',
  'ol',
  'li',
  'blockquote',
  'strong',
  'em',
  'u',
  'a',
  'img',
  'figure',
  'figcaption',
]

const ALLOWED_ATTR = ['href', 'target', 'rel', 'src', 'alt', 'width', 'height', 'loading']

const SAFE_URL_SCHEMES = /^(?:https?:|mailto:|tel:|#)/i
const STORAGE_URL = process.env.NEXT_PUBLIC_SUPABASE_STORAGE_URL ?? ''

let _purify: ReturnType<typeof DOMPurify> | null = null

function getPurify(): ReturnType<typeof DOMPurify> {
  if (_purify) return _purify
  const win = new JSDOM('').window as unknown as Parameters<typeof DOMPurify>[0]
  _purify = DOMPurify(win)

  // Force rel="noopener noreferrer nofollow" sur tous les <a> avec target
  _purify.addHook('afterSanitizeAttributes', (node: Element) => {
    if (node.tagName === 'A') {
      if (node.getAttribute('target') === '_blank') {
        node.setAttribute('rel', 'noopener noreferrer nofollow')
      }
      const href = node.getAttribute('href') ?? ''
      if (!SAFE_URL_SCHEMES.test(href)) {
        node.removeAttribute('href')
        node.removeAttribute('target')
      }
    }
    if (node.tagName === 'IMG') {
      const src = node.getAttribute('src') ?? ''
      // N'autoriser que les images depuis Supabase Storage ou data: pour blur placeholder
      if (STORAGE_URL && !src.startsWith(STORAGE_URL) && !src.startsWith('data:')) {
        node.removeAttribute('src')
      }
      node.setAttribute('loading', 'lazy')
    }
  })

  return _purify
}

const escape = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const HEADING_TAGS = new Set(['h2', 'h3', 'h4'])
const FORMAT_BOLD = 1
const FORMAT_ITALIC = 1 << 1
const FORMAT_UNDERLINE = 1 << 3

function renderText(node: LexicalNode): string {
  const t = escape(node.text ?? '')
  const f = typeof node.format === 'number' ? node.format : 0
  let out = t
  if (f & FORMAT_BOLD) out = `<strong>${out}</strong>`
  if (f & FORMAT_ITALIC) out = `<em>${out}</em>`
  if (f & FORMAT_UNDERLINE) out = `<u>${out}</u>`
  return out
}

function renderChildren(children: LexicalNode[] | undefined): string {
  return (children ?? []).map(renderNode).join('')
}

function renderNode(node: LexicalNode): string {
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
      const href = typeof node.url === 'string' ? node.url : ''
      const safeHref = SAFE_URL_SCHEMES.test(href) ? escape(href) : '#'
      const isExternal = /^https?:/.test(href)
      const rel = isExternal ? ' rel="noopener noreferrer nofollow"' : ''
      const target = isExternal ? ' target="_blank"' : ''
      return `<a href="${safeHref}"${target}${rel}>${renderChildren(node.children)}</a>`
    }
    case 'upload': {
      // Image uploadée dans Payload
      const url = typeof node.url === 'string' ? node.url : ''
      const alt = escape(typeof node.alt === 'string' ? node.alt : '')
      if (!url) return ''
      return `<figure><img src="${escape(url)}" alt="${alt}" loading="lazy" /></figure>`
    }
    default:
      return renderChildren(node.children)
  }
}

export function sanitizeLexicalToHtml(content: LexicalRoot): string {
  if (!content?.root.children) return ''
  const raw = renderChildren(content.root.children)
  const purify = getPurify()
  return purify.sanitize(raw, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    FORCE_BODY: false,
  })
}
