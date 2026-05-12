'use client'

import { useState, useRef, useEffect } from 'react'
import { LexicalRenderer } from '../cms/lexical-renderer'
import type { LexicalRoot } from '../../lib/payload/lexical'

interface LexicalDescriptionProps {
  content: LexicalRoot
  nom: string
}

export function LexicalDescription({ content, nom }: LexicalDescriptionProps) {
  const [expanded, setExpanded] = useState(false)
  const [needsExpand, setNeedsExpand] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (contentRef.current) {
      setNeedsExpand(contentRef.current.scrollHeight > 600)
    }
  }, [content])

  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  const hasContent = content?.root?.children && content.root.children.length > 0

  if (!hasContent) {
    return (
      <p className="text-muted-foreground text-sm italic">
        {nom} appartient à l&apos;ensemble pastoral Nîmes Sud-Ouest.
      </p>
    )
  }

  return (
    <div>
      <div
        ref={contentRef}
        className={`prose prose-sm dark:prose-invert max-w-none ${
          !expanded && needsExpand ? 'max-h-[600px] overflow-hidden' : ''
        }`}
      >
        <LexicalRenderer content={content} />
      </div>
      {needsExpand ? (
        <button
          onClick={() => {
            setExpanded((v) => !v)
          }}
          className="text-primary focus-visible:ring-ring mt-2 text-sm font-medium underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2"
          aria-expanded={expanded}
        >
          {expanded ? 'Lire moins' : 'Lire plus'}
        </button>
      ) : null}
    </div>
  )
}
