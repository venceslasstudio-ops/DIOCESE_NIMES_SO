'use client'

import { useCallback, useEffect, useRef, type KeyboardEvent } from 'react'

import type { SearchHit } from '@/lib/search/provider'
import { renderHighlightedSnippet } from '@/lib/search/highlight-renderer'

const INDEX_ICONS: Record<string, string> = {
  annonces: '[A]',
  homelies: '[H]',
  evenements: '[E]',
  groupes: '[G]',
}

const INDEX_LABELS: Record<string, string> = {
  annonces: 'Annonce',
  homelies: 'Homélie',
  evenements: 'Événement',
  groupes: 'Groupe',
}

interface SearchHintsProps {
  hits: SearchHit[]
  query: string
  activeIndex: number
  visible: boolean
  onSelect: (hit: SearchHit) => void
  onViewAll: () => void
  onClose: () => void
  id: string
}

export function SearchHints({
  hits,
  query,
  activeIndex,
  visible,
  onSelect,
  onViewAll,
  onClose,
  id,
}: SearchHintsProps) {
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    if (activeIndex >= 0 && listRef.current) {
      const item = listRef.current.children[activeIndex] as HTMLElement | undefined
      item?.scrollIntoView({ block: 'nearest' })
    }
  }, [activeIndex])

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLUListElement>) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    },
    [onClose],
  )

  if (!visible || hits.length === 0) return null

  return (
    <div
      className="bg-background border-border absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-xl border shadow-lg"
      role="region"
      aria-label="Suggestions de recherche"
    >
      <ul
        ref={listRef}
        id={id}
        role="listbox"
        className="max-h-[320px] overflow-y-auto py-1"
        onKeyDown={handleKeyDown}
      >
        {hits.map((hit, i) => (
          <li
            key={`${hit.indexName}-${hit.id}`}
            id={`${id}-option-${String(i)}`}
            role="option"
            aria-selected={i === activeIndex}
            tabIndex={-1}
            className={`flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors ${
              i === activeIndex ? 'bg-accent/10' : 'hover:bg-muted/50'
            }`}
            onClick={() => {
              onSelect(hit)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onSelect(hit)
              }
            }}
          >
            <span
              className="text-muted-foreground mt-0.5 flex-shrink-0 font-mono text-[10px]"
              aria-hidden="true"
            >
              {INDEX_ICONS[hit.indexName] ?? '[?]'}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">
                {renderHighlightedSnippet(hit.title)}
              </div>
              {hit.snippet ? (
                <div className="text-muted-foreground mt-0.5 line-clamp-1 text-xs">
                  {renderHighlightedSnippet(hit.snippet)}
                </div>
              ) : null}
              <div className="mt-1 flex items-center gap-2">
                <span className="text-muted-foreground/70 text-[10px] tracking-wider uppercase">
                  {INDEX_LABELS[hit.indexName] ?? hit.indexName}
                </span>
                {hit.paroisseSlug ? (
                  <span className="bg-muted text-muted-foreground rounded-full px-1.5 py-0.5 text-[10px]">
                    {hit.paroisseSlug}
                  </span>
                ) : null}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="border-border border-t px-4 py-2">
        <button
          type="button"
          className="text-primary hover:text-primary/80 w-full py-1 text-center text-sm font-medium transition-colors"
          onClick={() => {
            onViewAll()
          }}
        >
          Voir tous les résultats pour «&nbsp;{query}&nbsp;»
        </button>
      </div>
    </div>
  )
}
