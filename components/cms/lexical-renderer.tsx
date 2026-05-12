'use client'

import React from 'react'
import Image from 'next/image'
import type { LexicalNode, LexicalRoot } from '../../lib/payload/lexical'

const FORMAT_BOLD = 1
const FORMAT_ITALIC = 1 << 1

function sanitizeHref(url: string | undefined): string {
  if (!url) return '#'
  // Reject javascript: and data: URLs
  if (/^(javascript|data|vbscript):/i.test(url)) return '#'
  return url
}

function TextNode({ node }: { node: LexicalNode }): React.ReactNode {
  const text = node.text ?? ''
  const f = typeof node.format === 'number' ? node.format : 0
  let element: React.ReactNode = text
  if (f & FORMAT_BOLD) element = <strong>{element}</strong>
  if (f & FORMAT_ITALIC) element = <em>{element}</em>
  return element
}

function renderChildren(nodes: LexicalNode[] | undefined): React.ReactNode {
  if (!nodes) return null
  return nodes.map((child, i) => {
    switch (child.type) {
      case 'text':
        return <TextNode key={i} node={child} />
      case 'paragraph':
        return <p key={i}>{renderChildren(child.children)}</p>
      case 'heading': {
        const tag = typeof child.tag === 'string' ? child.tag : 'h2'
        const HeadingTag = tag as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
        return <HeadingTag key={i}>{renderChildren(child.children)}</HeadingTag>
      }
      case 'list': {
        const ListTag = child.listType === 'number' ? 'ol' : 'ul'
        return <ListTag key={i}>{renderChildren(child.children)}</ListTag>
      }
      case 'listitem':
        return <li key={i}>{renderChildren(child.children)}</li>
      case 'quote':
        return <blockquote key={i}>{renderChildren(child.children)}</blockquote>
      case 'link': {
        const href = sanitizeHref(child.url)
        return (
          <a
            key={i}
            href={href}
            rel="noopener noreferrer ugc"
            className="text-primary underline underline-offset-2 hover:no-underline"
          >
            {renderChildren(child.children)}
          </a>
        )
      }
      case 'linebreak': {
        return <br key={i} />
      }
      case 'image': {
        const src = typeof child.src === 'string' ? child.src : undefined
        const alt = typeof child.altText === 'string' ? child.altText : ''
        if (!src) return null
        const w = typeof child.width === 'number' ? child.width : 800
        const h = typeof child.height === 'number' ? child.height : 450
        return (
          <Image
            key={i}
            src={src}
            alt={alt}
            width={w}
            height={h}
            className="my-4 h-auto w-full rounded-lg object-cover"
            loading="lazy"
          />
        )
      }
      default:
        // Nœuds inconnus ignorés pour la sécurité (anti-XSS)
        return null
    }
  })
}

interface LexicalRendererProps {
  content: LexicalRoot
}

export function LexicalRenderer({ content }: LexicalRendererProps): React.ReactNode {
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (!content?.root?.children) return null
  return <>{renderChildren(content.root.children)}</>
}
