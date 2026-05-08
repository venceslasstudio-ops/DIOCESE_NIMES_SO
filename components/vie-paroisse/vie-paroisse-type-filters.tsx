'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'

type TypeFilter = 'tous' | 'deces' | 'mariage' | 'bapteme'

const FILTERS: { value: TypeFilter; label: string }[] = [
  { value: 'tous', label: 'Tout' },
  { value: 'deces', label: 'Décès' },
  { value: 'mariage', label: 'Mariages' },
  { value: 'bapteme', label: 'Baptêmes' },
]

interface VieParoisseTypeFiltersProps {
  currentType?: string | null
}

export function VieParoisseTypeFilters({ currentType }: VieParoisseTypeFiltersProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const setFilter = useCallback(
    (value: TypeFilter) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value === 'tous') {
        params.delete('type')
      } else {
        params.set('type', value)
      }
      params.delete('cursor')
      router.push(`${pathname}?${params.toString()}`)

      if (typeof window !== 'undefined' && 'plausible' in window) {
        const fn = (window as unknown as Record<string, unknown>).plausible
        if (typeof fn === 'function') {
          ;(fn as (event: string, opts: { props: Record<string, string> }) => void)(
            'Vie Paroisse Filter',
            { props: { type: value, paroisse: searchParams.get('paroisse') ?? 'toutes' } },
          )
        }
      }
    },
    [pathname, router, searchParams],
  )

  const active = currentType ?? 'tous'

  return (
    <div role="group" aria-label="Filtrer par type" className="flex flex-wrap gap-2">
      {FILTERS.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          onClick={() => { setFilter(value) }}
          aria-pressed={active === value}
          className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
            active === value
              ? 'bg-[var(--color-primary)] text-[var(--color-background)]'
              : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)]'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
