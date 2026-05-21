'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import dynamic from 'next/dynamic'

const VoiceSearchButton = dynamic(
  () => import('@/components/search/voice-search-button').then((m) => m.VoiceSearchButton),
  { ssr: false, loading: () => null },
)

/**
 * Fully functional search input for /recherche.
 *
 * Replaces the previous static `<span>` + `<noscript>` fallback in
 * `page.tsx` which prevented users from typing when JS was enabled
 * (the noscript fallback is only rendered when JS is disabled).
 *
 * - Controlled input bound to the `q` URL param.
 * - Debounced URL update (300ms) so the SearchResultsClient refetches
 *   without spamming `/api/search`.
 * - Submit (Enter) flushes the debounce + blurs.
 * - Voice button uses the existing `<VoiceSearchButton>` wire-up which
 *   transcribes into the input.
 */
export function RechercheInput() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initial = searchParams.get('q') ?? ''
  const [value, setValue] = useState(initial)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const ignoreNextSync = useRef(false)

  // Keep input synced with URL when user navigates back/forward
  useEffect(() => {
    if (ignoreNextSync.current) {
      ignoreNextSync.current = false
      return
    }
    setValue(searchParams.get('q') ?? '')
  }, [searchParams])

  const pushQuery = (q: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (q.trim()) params.set('q', q.trim())
    else params.delete('q')
    ignoreNextSync.current = true
    router.replace(`/recherche${params.toString() ? `?${params.toString()}` : ''}`, {
      scroll: false,
    })
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value
    setValue(next)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      pushQuery(next)
    }, 300)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (debounceRef.current) clearTimeout(debounceRef.current)
    pushQuery(value)
    inputRef.current?.blur()
  }

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  const handleVoiceResult = (transcript: string, isFinal: boolean) => {
    setValue(transcript)
    if (isFinal) {
      pushQuery(transcript)
      inputRef.current?.focus()
    }
  }

  return (
    <form
      method="GET"
      action="/recherche"
      role="search"
      onSubmit={handleSubmit}
      style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 10px 6px 14px',
        borderRadius: 'var(--r-pill)',
        background: 'var(--c-neutral-100)',
      }}
    >
      <svg
        width={16}
        height={16}
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--c-text-muted)"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        ref={inputRef}
        type="search"
        name="q"
        value={value}
        onChange={handleChange}
        placeholder="Rechercher annonces, homélies, événements…"
        aria-label="Rechercher dans le site"
        autoFocus
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        style={{
          flex: 1,
          border: 'none',
          outline: 'none',
          background: 'transparent',
          fontFamily: 'inherit',
          fontSize: 14,
          color: 'var(--c-text)',
          minWidth: 0,
        }}
      />
      {value ? (
        <button
          type="button"
          aria-label="Effacer la recherche"
          onClick={() => {
            setValue('')
            pushQuery('')
            inputRef.current?.focus()
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 24,
            height: 24,
            borderRadius: 12,
            border: 'none',
            background: 'transparent',
            color: 'var(--c-text-muted)',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      ) : null}
      <VoiceSearchButton onResult={handleVoiceResult} />
    </form>
  )
}
