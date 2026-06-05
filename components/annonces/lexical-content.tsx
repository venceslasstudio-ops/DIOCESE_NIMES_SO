import Image from 'next/image'

interface LexNode {
  type?: string
  children?: LexNode[]
  text?: string
  format?: number
  tag?: string
  listType?: string
  url?: string
  value?: { url?: string; alt?: string; width?: number; height?: number }
}

interface Props {
  data: {
    root?: {
      children?: LexNode[]
    }
  }
  /** Couleur de la paroisse — utilisee pour la border-left des blockquotes (canvas style) */
  paroisseColor?: string
}

// URL allowlist : https, http, mailto, tel, ancres
const SAFE_HREF_RE = /^(?:https?:|mailto:|tel:|#)/i

function renderTextNode(node: LexNode): React.ReactNode {
  const t = node.text ?? ''
  const f = typeof node.format === 'number' ? node.format : 0
  let out: React.ReactNode = t
  if (f & 1) out = <strong>{out}</strong>
  if (f & 2) out = <em>{out}</em>
  if (f & 8) out = <u>{out}</u>
  return out
}

function kids(children: LexNode[], prefix: string, paroisseColor: string): React.ReactNode[] {
  return children.map((child, i) => renderLexNode(child, `${prefix}-${String(i)}`, paroisseColor))
}

function renderLexNode(node: LexNode, key: string, paroisseColor: string): React.ReactNode {
  const type = node.type ?? ''
  const children = node.children ?? []

  switch (type) {
    case 'text':
      return <span key={key}>{renderTextNode(node)}</span>

    case 'linebreak':
      return <br key={key} />

    case 'paragraph':
      return (
        <p
          key={key}
          style={{ marginBottom: 16, color: 'var(--c-text)', lineHeight: 1.6, fontSize: 15 }}
        >
          {kids(children, key, paroisseColor)}
        </p>
      )

    case 'heading': {
      const rawTag = node.tag ?? 'h2'
      const Tag = (['h2', 'h3', 'h4'].includes(rawTag) ? rawTag : 'h2') as 'h2' | 'h3' | 'h4'
      const style: React.CSSProperties =
        Tag === 'h2'
          ? {
              fontFamily: 'var(--ff-display)',
              fontSize: 22,
              fontWeight: 600,
              marginTop: 28,
              marginBottom: 10,
            }
          : Tag === 'h3'
            ? {
                fontFamily: 'var(--ff-display)',
                fontSize: 18,
                fontWeight: 600,
                marginTop: 20,
                marginBottom: 8,
              }
            : { fontWeight: 600, marginTop: 16, marginBottom: 6 }
      return (
        <Tag key={key} style={style}>
          {kids(children, key, paroisseColor)}
        </Tag>
      )
    }

    case 'list': {
      const Tag = node.listType === 'number' ? 'ol' : 'ul'
      const style: React.CSSProperties =
        Tag === 'ol'
          ? { listStyleType: 'decimal', paddingLeft: 20, marginBottom: 16 }
          : { listStyleType: 'disc', paddingLeft: 20, marginBottom: 16 }
      return (
        <Tag key={key} style={style}>
          {kids(children, key, paroisseColor)}
        </Tag>
      )
    }

    case 'listitem':
      return (
        <li key={key} style={{ marginBottom: 4 }}>
          {kids(children, key, paroisseColor)}
        </li>
      )

    case 'quote':
      // Editorial blockquote — no left-stripe (anti-pattern). Italic Playfair
      // pulled left of the column with subtle paroisse-tinted quote glyphs
      // does the emphasis instead.
      return (
        <blockquote
          key={key}
          style={{
            margin: '20px 0',
            padding: '0 16px 0 20px',
            position: 'relative',
            fontFamily: 'var(--ff-display)',
            fontStyle: 'italic',
            color: 'var(--c-text)',
            fontSize: 17,
            lineHeight: 1.5,
            textWrap: 'pretty',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: -2,
              left: 0,
              fontFamily: 'var(--ff-display)',
              fontSize: 28,
              lineHeight: 1,
              color: paroisseColor,
              opacity: 0.55,
            }}
          >
            “
          </span>
          {kids(children, key, paroisseColor)}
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
          style={{
            color: 'var(--c-secondary)',
            textDecoration: 'underline',
            textUnderlineOffset: 2,
          }}
        >
          {kids(children, key, paroisseColor)}
        </a>
      )
    }

    case 'upload': {
      const media = node.value
      if (!media?.url || typeof media.url !== 'string') return null
      const w = typeof media.width === 'number' ? media.width : 800
      const h = typeof media.height === 'number' ? media.height : 450
      return (
        <figure key={key} style={{ margin: '16px 0' }}>
          <Image
            src={media.url}
            alt={typeof media.alt === 'string' ? media.alt : ''}
            width={w}
            height={h}
            style={{ maxWidth: '100%', borderRadius: 'var(--r-3)' }}
          />
        </figure>
      )
    }

    default:
      return children.length > 0 ? (
        <span key={key}>{kids(children, key, paroisseColor)}</span>
      ) : null
  }
}

export function LexicalContent({ data, paroisseColor = 'var(--c-secondary)' }: Props) {
  const nodes = data.root?.children ?? []
  if (nodes.length === 0) return null
  return (
    <div style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--c-text)' }}>
      {nodes.map((node: LexNode, i: number) => renderLexNode(node, String(i), paroisseColor))}
    </div>
  )
}
