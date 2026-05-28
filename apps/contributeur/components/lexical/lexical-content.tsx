/**
 * Rendu minimaliste d'un Lexical RichText (Payload). Pas de 'use client' — RSC pur.
 * Supporte : paragraph, heading, list/listitem, link, quote, text avec format bitmask
 * (bold=1, italic=2, strike=4, underline=8, code=16).
 *
 * Copié depuis apps/paroissien/components/lexical/lexical-content.tsx.
 */
import type { ReactNode } from 'react'
import type { LexicalNode, LexicalRoot } from '@/lib/supabase/types'

interface Props {
  data: LexicalRoot | null
}

const FORMAT_BOLD = 1
const FORMAT_ITALIC = 1 << 1
const FORMAT_STRIKE = 1 << 2
const FORMAT_UNDERLINE = 1 << 3
const FORMAT_CODE = 1 << 4

function renderText(node: LexicalNode, key: number): ReactNode {
  const text = node.text ?? ''
  let out: ReactNode = text
  const f = (node.format as number | undefined) ?? 0
  if (f & FORMAT_CODE) out = <code key={`c-${String(key)}`}>{out}</code>
  if (f & FORMAT_BOLD) out = <strong>{out}</strong>
  if (f & FORMAT_ITALIC) out = <em>{out}</em>
  if (f & FORMAT_UNDERLINE) out = <u>{out}</u>
  if (f & FORMAT_STRIKE) out = <s>{out}</s>
  return <span key={key}>{out}</span>
}

function renderChildren(nodes: LexicalNode[] | undefined): ReactNode[] {
  if (!nodes) return []
  return nodes.map((n, i) => renderNode(n, i))
}

function renderNode(node: LexicalNode, key: number): ReactNode {
  switch (node.type) {
    case 'text':
      return renderText(node, key)
    case 'linebreak':
      return <br key={key} />
    case 'paragraph':
      return (
        <p key={key} style={{ margin: '0 0 12px 0' }}>
          {renderChildren(node.children)}
        </p>
      )
    case 'heading': {
      const tag = (node.tag as string | undefined) ?? 'h3'
      const allowed = new Set(['h1', 'h2', 'h3', 'h4'])
      const Tag = (allowed.has(tag) ? tag : 'h3') as 'h2' | 'h3' | 'h4'
      return (
        <Tag key={key} style={{ margin: '18px 0 8px 0' }}>
          {renderChildren(node.children)}
        </Tag>
      )
    }
    case 'list': {
      const tag = (node.tag as string | undefined) ?? 'ul'
      const Tag = (tag === 'ol' ? 'ol' : 'ul') as 'ul' | 'ol'
      return (
        <Tag key={key} style={{ paddingLeft: 20, margin: '0 0 12px 0' }}>
          {renderChildren(node.children)}
        </Tag>
      )
    }
    case 'listitem':
      return <li key={key}>{renderChildren(node.children)}</li>
    case 'link': {
      const fields = node.fields as { url?: string; newTab?: boolean } | undefined
      const url = fields?.url ?? '#'
      return (
        <a
          key={key}
          href={url}
          target={fields?.newTab ? '_blank' : undefined}
          rel={fields?.newTab ? 'noopener noreferrer' : undefined}
          style={{ color: 'var(--c-primary)', textDecoration: 'underline' }}
        >
          {renderChildren(node.children)}
        </a>
      )
    }
    case 'quote':
      return (
        <blockquote
          key={key}
          style={{
            borderLeft: '3px solid var(--c-border)',
            paddingLeft: 12,
            margin: '12px 0',
            fontStyle: 'italic',
            color: 'var(--c-text-muted)',
          }}
        >
          {renderChildren(node.children)}
        </blockquote>
      )
    default:
      if (node.children) {
        return <span key={key}>{renderChildren(node.children)}</span>
      }
      return null
  }
}

export function LexicalContent({ data }: Props) {
  if (!data?.root?.children) return null
  return <>{renderChildren(data.root.children)}</>
}
