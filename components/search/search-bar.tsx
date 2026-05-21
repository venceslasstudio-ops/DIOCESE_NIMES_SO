'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import dynamic from 'next/dynamic'
import { toast } from 'sonner'

import type { SearchHit, SearchResults } from '@/lib/search/provider'
import { useGlobalSearchShortcut } from '@/hooks/use-global-search-shortcut'
import { trackEvent } from '@/lib/analytics/plausible'
import { SearchHints } from './search-hints'
import { SearchSheet } from './search-sheet'

const VoiceSearchButton = dynamic(
  () => import('./voice-search-button').then((mod) => mod.VoiceSearchButton),
  {
    ssr: false,
    loading: () => (
      <div aria-hidden="true" className="bg-muted/40 mx-0.5 h-7 w-7 animate-pulse rounded-full" />
    ),
  },
)

function useDebouncedSearch(delay: number) {
  const [results, setResults] = useState<SearchResults | null>(null)
  const [loading, setLoading] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const run = useCallback(
    (q: string) => {
      if (timerRef.current) clearTimeout(timerRef.current)

      if (q.length < 2) {
        setResults(null)
        setLoading(false)
        return
      }

      setLoading(true)
      timerRef.current = setTimeout(() => {
        void (async () => {
          try {
            const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=5`)
            if (res.ok) {
              const json: unknown = await res.json()
              setResults(json as SearchResults)
            }
          } finally {
            setLoading(false)
          }
        })()
      }, delay)
    },
    [delay],
  )

  return { results, loading, run }
}

const HIDDEN_PATH_PREFIXES = [
  '/connexion',
  '/onboarding',
  '/offline',
  '/maintenance',
  '/admin',
  '/recherche',
] as const

export function SearchBar() {
  const pathname = usePathname()
  if (pathname && HIDDEN_PATH_PREFIXES.some((p) => pathname.startsWith(p))) return null
  return <SearchBarInner />
}

function SearchBarInner() {
  const [query, setQuery] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [hintsVisible, setHintsVisible] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [voiceListening, setVoiceListening] = useState(false)
  const [voiceEnabled, _setVoiceEnabled] = useState(() => {
    if (typeof window === 'undefined') return true
    const stored = localStorage.getItem('voiceSearchEnabled')
    return stored === null ? true : stored === 'true'
  })
  const inputRef = useRef<HTMLInputElement>(null)
  const micBtnRef = useRef<HTMLButtonElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  const { results, run } = useDebouncedSearch(200)
  const hits = useMemo(() => results?.hits ?? [], [results])

  const openSheet = useCallback(() => {
    setSheetOpen(true)
  }, [])
  const closeSheet = useCallback(() => {
    setSheetOpen(false)
  }, [])

  useGlobalSearchShortcut({
    onOpen: () => {
      inputRef.current?.focus()
      inputRef.current?.select()
    },
    enabled: !sheetOpen,
  })

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value
      setQuery(val)
      setActiveIndex(-1)
      setHintsVisible(val.length >= 2)
      run(val)
    },
    [run],
  )

  const handleSelect = useCallback(
    (hit: SearchHit) => {
      router.push(hit.url)
      setHintsVisible(false)
      setQuery('')
    },
    [router],
  )

  const handleViewAll = useCallback(() => {
    router.push(`/recherche?q=${encodeURIComponent(query)}`)
    setHintsVisible(false)
  }, [router, query])

  const handleClear = useCallback(() => {
    setQuery('')
    setHintsVisible(false)
    setActiveIndex(-1)
    inputRef.current?.focus()
  }, [])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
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
      } else if (e.key === 'Escape') {
        if (query) {
          handleClear()
        } else {
          inputRef.current?.blur()
          setHintsVisible(false)
        }
      }
    },
    [hits, activeIndex, query, handleSelect, handleViewAll, handleClear],
  )

  const handleVoiceStart = useCallback(() => {
    setVoiceListening(true)
    trackEvent('Voice Search Triggered')
  }, [])

  const handleVoiceEnd = useCallback(() => {
    setVoiceListening(false)
  }, [])

  const handleVoiceResult = useCallback(
    (transcript: string, isFinal: boolean) => {
      setQuery(transcript)
      if (transcript.length >= 2) {
        setHintsVisible(true)
        run(transcript)
      }
      if (isFinal) {
        trackEvent('Voice Search Completed', { qLen: transcript.length, success: true })
        router.push(`/recherche?q=${encodeURIComponent(transcript)}`)
        setHintsVisible(false)
        setVoiceListening(false)
        setTimeout(() => {
          micBtnRef.current?.blur()
        }, 200)
      }
    },
    [run, router],
  )

  const handleVoiceError = useCallback((message: string, code?: string) => {
    if (code === 'not-allowed') {
      toast.error(
        <div>
          <p>{message}</p>
          <p className="mt-1 text-xs opacity-80">
            Vous pouvez réactiver l&apos;accès dans les paramètres de votre navigateur.
          </p>
        </div>,
      )
    } else {
      toast.error(message)
    }
    if (code) {
      trackEvent('Voice Search Error', { code })
    }
  }, [])

  const handleBlur = useCallback((e: React.FocusEvent) => {
    if (!containerRef.current?.contains(e.relatedTarget)) {
      setHintsVisible(false)
    }
  }, [])

  const resultCount = hits.length

  return (
    <>
      <div ref={containerRef} className="relative hidden md:block">
        <div className="relative">
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded={hintsVisible ? resultCount > 0 : false}
            aria-controls="search-hints-desktop"
            aria-activedescendant={
              activeIndex >= 0 ? `search-hints-desktop-option-${String(activeIndex)}` : undefined
            }
            aria-label="Rechercher dans le site"
            aria-autocomplete="list"
            value={query}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              if (query.length >= 2) setHintsVisible(true)
            }}
            onBlur={handleBlur}
            placeholder="Rechercher (/)"
            className="border-border bg-muted/40 placeholder:text-muted-foreground focus:ring-primary/40 h-9 w-[280px] max-w-[400px] rounded-full border px-4 pr-16 text-sm transition-[width] focus:w-[400px] focus:ring-2 focus:outline-none"
          />
          <div className="absolute top-1/2 right-1 flex -translate-y-1/2 items-center gap-0.5">
            <VoiceSearchButton
              ref={micBtnRef}
              onResult={handleVoiceResult}
              onError={handleVoiceError}
              onStart={handleVoiceStart}
              onEnd={handleVoiceEnd}
              enabled={voiceEnabled}
            />
            {query ? (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Effacer la recherche"
                className="text-muted-foreground hover:text-foreground inline-flex h-6 min-h-[24px] w-6 min-w-[24px] items-center justify-center p-1.5 transition-colors"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            ) : (
              <span
                className="text-muted-foreground/50 px-1 text-xs select-none"
                aria-hidden="true"
              >
                /
              </span>
            )}
          </div>
        </div>

        {voiceListening ? (
          <div
            data-testid="voice-listening-banner"
            aria-live="polite"
            className="text-muted-foreground mt-2 text-center text-xs"
          >
            🎤 En écoute… (parlez maintenant) — la voix est traitée par votre navigateur, jamais
            envoyée à nos serveurs.
          </div>
        ) : null}
        <div aria-live="polite" aria-atomic="false" className="sr-only">
          {voiceListening && query ? `Transcription en cours : ${query}` : ''}
        </div>
        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {hintsVisible && query.length >= 2
            ? `${String(resultCount)} résultat${resultCount !== 1 ? 's' : ''}`
            : ''}
        </div>

        <div className="relative">
          <SearchHints
            hits={hits}
            query={query}
            activeIndex={activeIndex}
            visible={hintsVisible ? resultCount > 0 : false}
            onSelect={handleSelect}
            onViewAll={handleViewAll}
            onClose={() => {
              setHintsVisible(false)
            }}
            id="search-hints-desktop"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={openSheet}
        aria-label="Ouvrir la recherche"
        className="text-muted-foreground hover:text-foreground hover:bg-muted/60 flex h-9 w-9 items-center justify-center rounded-full transition-colors md:hidden"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
      </button>

      <SearchSheet open={sheetOpen} onClose={closeSheet} />
    </>
  )
}
