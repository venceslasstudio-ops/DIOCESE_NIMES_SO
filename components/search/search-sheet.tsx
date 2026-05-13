'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

import type { SearchHit, SearchResults } from '@/lib/search/provider'
import { useGlobalSearchShortcut } from '@/hooks/use-global-search-shortcut'
import { SearchHints } from './search-hints'

interface SearchSheetProps {
  open: boolean
  onClose: () => void
}

function useDebouncedSearch(query: string, delay: number) {
  const [results, setResults] = useState<SearchResults | null>(null)
  const [loading, setLoading] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current)

    if (query.length < 2) {
      setResults(null)
      return
    }

    setLoading(true)
    timerRef.current = setTimeout(() => {
      void (async () => {
        try {
          const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&limit=5`)
          if (res.ok) {
            const json: unknown = await res.json()
            setResults(json as SearchResults)
          }
        } finally {
          setLoading(false)
        }
      })()
    }, delay)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [query, delay])

  return { results, loading }
}

export function SearchSheet({ open, onClose }: SearchSheetProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  const { results } = useDebouncedSearch(query, 200)
  const hits = useMemo(() => results?.hits ?? [], [results])

  useGlobalSearchShortcut({
    onOpen: onClose,
    enabled: open,
  })

  useEffect(() => {
    if (!open) {
      setQuery('')
      setActiveIndex(-1)
      return
    }
    const timer = setTimeout(() => {
      inputRef.current?.focus()
    }, 50)
    return () => {
      clearTimeout(timer)
    }
  }, [open])

  useEffect(() => {
    if (!open) return

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  const handleSelect = useCallback(
    (hit: SearchHit) => {
      router.push(hit.url)
      onClose()
    },
    [router, onClose],
  )

  const handleViewAll = useCallback(() => {
    router.push(`/recherche?q=${encodeURIComponent(query)}`)
    onClose()
  }, [router, query, onClose])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIndex((i) => Math.min(i + 1, hits.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIndex((i) => Math.max(i - 1, -1))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        if (activeIndex >= 0 && hits[activeIndex]) {
          handleSelect(hits[activeIndex])
        } else if (query.length >= 2) {
          handleViewAll()
        }
      }
    },
    [hits, activeIndex, query, handleSelect, handleViewAll],
  )

  if (!open) return null

  const resultCount = hits.length

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="search-sheet-title"
      className="bg-background fixed inset-0 z-50 flex flex-col motion-safe:animate-[slideUp_200ms_ease-out]"
    >
      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>

      <div className="border-border flex items-center gap-3 border-b px-4 py-3">
        <span id="search-sheet-title" className="sr-only">
          Recherche
        </span>
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveIndex(-1)
            }}
            onKeyDown={handleKeyDown}
            placeholder="Rechercher..."
            aria-label="Rechercher dans le site"
            aria-autocomplete="list"
            aria-controls="search-sheet-hints"
            aria-activedescendant={
              activeIndex >= 0 ? `search-sheet-hints-option-${String(activeIndex)}` : undefined
            }
            className="placeholder:text-muted-foreground w-full bg-transparent text-base outline-none"
          />
          <div aria-live="polite" aria-atomic="true" className="sr-only">
            {query.length >= 2
              ? `${String(resultCount)} résultat${resultCount !== 1 ? 's' : ''}`
              : ''}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la recherche"
          className="text-muted-foreground hover:text-foreground px-2 py-1 transition-colors"
        >
          Annuler
        </button>
      </div>

      <div className="relative flex-1 overflow-y-auto px-4 pt-2">
        {resultCount > 0 ? (
          <SearchHints
            hits={hits}
            query={query}
            activeIndex={activeIndex}
            visible
            onSelect={handleSelect}
            onViewAll={handleViewAll}
            onClose={onClose}
            id="search-sheet-hints"
          />
        ) : query.length >= 2 ? (
          <p className="text-muted-foreground py-8 text-center text-sm">
            Aucun résultat pour «&nbsp;{query}&nbsp;»
          </p>
        ) : (
          <p className="text-muted-foreground py-8 text-center text-sm">
            Saisissez au moins 2 caractères pour lancer la recherche.
          </p>
        )}
      </div>
    </div>
  )
}
