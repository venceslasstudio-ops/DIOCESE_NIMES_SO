'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import { CATEGORIES, CATEGORIE_LABELS } from '@/lib/avatars/saints-catalog'
import type { ParoisseSlug } from '@/lib/avatars/types'

interface SaintFiltersProps {
  userParoisseSlug?: ParoisseSlug | null
  embed?: boolean
}

export function SaintFilters({ userParoisseSlug, embed = false }: SaintFiltersProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const activeCategory = searchParams.get('categorie') ?? ''
  const activeParoisse = searchParams.get('paroisse') === '1'

  const updateParam = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value === null || value === '') {
        params.delete(key)
      } else {
        params.set(key, value)
      }
      router.replace(`${pathname}?${params.toString()}`, { scroll: false })
    },
    [pathname, router, searchParams],
  )

  useEffect(() => {
    const timeout = setTimeout(() => {
      const current = searchParams.get('q') ?? ''
      if (query !== current) {
        updateParam('q', query || null)
      }
    }, 200)
    return () => {
      clearTimeout(timeout)
    }
  }, [query, searchParams, updateParam])

  return (
    <div className={`space-y-4 ${embed ? '' : 'mb-6'}`}>
      <div className="relative">
        <label htmlFor="q" className="sr-only">
          Rechercher un saint
        </label>
        <input
          id="q"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
          }}
          placeholder="Rechercher un saint..."
          className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 pl-10 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-primary)]/40 focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] focus:outline-none"
        />
        <svg
          className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-text-primary)]/40"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </div>

      <fieldset className="space-y-2">
        <legend className="sr-only">Filtrer par catégorie</legend>
        <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              updateParam('categorie', null)
            }}
            aria-pressed={activeCategory === ''}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              activeCategory === ''
                ? 'bg-[var(--color-primary)] text-white'
                : 'bg-[var(--color-surface)] text-[var(--color-text-primary)]/70 ring-1 ring-[var(--color-border)]'
            }`}
          >
            Tous
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                updateParam('categorie', activeCategory === cat ? null : cat)
              }}
              aria-pressed={activeCategory === cat}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                activeCategory === cat
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'bg-[var(--color-surface)] text-[var(--color-text-primary)]/70 ring-1 ring-[var(--color-border)]'
              }`}
            >
              {CATEGORIE_LABELS[cat]}
            </button>
          ))}
        </div>
      </fieldset>

      {userParoisseSlug ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              updateParam('paroisse', activeParoisse ? null : '1')
            }}
            aria-pressed={activeParoisse}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              activeParoisse
                ? 'bg-[var(--color-primary)] text-white'
                : 'bg-[var(--color-surface)] text-[var(--color-text-primary)]/70 ring-1 ring-[var(--color-border)]'
            }`}
          >
            Patrons de ma paroisse
          </button>
        </div>
      ) : null}
    </div>
  )
}
