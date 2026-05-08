import Image from 'next/image'
import type { Annonce } from '../../payload-types'

interface Props {
  data: Annonce['contenu']
}

type LexNode = Annonce['contenu']['root']['children'][number]

// URL allowlist : https, http, mailto, tel, ancres
const SAFE_HREF_RE = /^(?:https?:|mailto:|tel:|#)/i

function renderTextNode(node: LexNode): React.ReactNode {
  const t = (node.text as string | undefined) ?? ''
  const f = typeof node.format === 'number' ? node.format : 0
  let out: React.ReactNode = t
  if (f & 1) out = <strong>{out}</strong>
  if (f & 2) out = <em>{out}</em>
  if (f & 8) out = <u>{out}</u>
  return out
}

function kids(children: LexNode[], prefix: string): React.ReactNode[] {
  return children.map((child, i) => renderLexNode(child, `${prefix}-${String(i)}`))
}

function renderLexNode(node: LexNode, key: string): React.ReactNode {
  const type = node.type as string
  const children = (node.children as LexNode[] | undefined) ?? []

  switch (type) {
    case 'text':
      return <span key={key}>{renderTextNode(node)}</span>

    case 'linebreak':
      return <br key={key} />

    case 'paragraph':
      return (
        <p key={key} className="text-foreground/90 mb-4 leading-relaxed">
          {kids(children, key)}
        </p>
      )

    case 'heading': {
      const rawTag = (node.tag as string | undefined) ?? 'h2'
      const Tag = (['h2', 'h3', 'h4'].includes(rawTag) ? rawTag : 'h2') as 'h2' | 'h3' | 'h4'
      const cls =
        Tag === 'h2'
          ? 'font-display text-2xl font-semibold mt-8 mb-3'
          : Tag === 'h3'
            ? 'font-display text-xl font-semibold mt-6 mb-2'
            : 'font-semibold mt-5 mb-2'
      return (
        <Tag key={key} className={cls}>
          {kids(children, key)}
        </Tag>
      )
    }

    case 'list': {
      const Tag = (node.listType as string | undefined) === 'number' ? 'ol' : 'ul'
      const cls =
        Tag === 'ol' ? 'list-decimal pl-5 mb-4 space-y-1' : 'list-disc pl-5 mb-4 space-y-1'
      return (
        <Tag key={key} className={cls}>
          {kids(children, key)}
        </Tag>
      )
    }

    case 'listitem':
      return <li key={key}>{kids(children, key)}</li>

    case 'quote':
      return (
        <blockquote
          key={key}
          className="border-primary/40 text-muted-foreground my-4 border-l-4 pl-4 italic"
        >
          {kids(children, key)}
        </blockquote>
      )

    case 'link': {
      const href = typeof node.url === 'string' ? node.url : ''
      const safe = SAFE_HREF_RE.test(href) ? href : '#'
      const ext = /^https?:/.test(href)
      return (
        <a
          key={key}
          href={safe}
          {...(ext ? { target: '_blank', rel: 'noopener noreferrer nofollow' } : {})}
          className="text-primary underline underline-offset-2 hover:opacity-80"
        >
          {kids(children, key)}
        </a>
      )
    }

    case 'upload': {
      const media = node.value as { url?: string; alt?: string; width?: number; height?: number } | undefined
      if (!media?.url || typeof media.url !== 'string') return null
      const w = typeof media.width === 'number' ? media.width : 800
      const h = typeof media.height === 'number' ? media.height : 450
      return (
        <figure key={key} className="my-4">
          <Image
            src={media.url}
            alt={typeof media.alt === 'string' ? media.alt : ''}
            width={w}
            height={h}
            className="max-w-full rounded-lg"
          />
        </figure>
      )
    }

    default:
      return children.length > 0 ? <span key={key}>{kids(children, key)}</span> : null
  }
}

export function LexicalContent({ data }: Props) {
  const nodes = data.root.children
  if (nodes.length === 0) return null
  return (
    <div className="max-w-none text-base leading-relaxed">
      {nodes.map((node, i) => renderLexNode(node, String(i)))}
    </div>
  )
}
