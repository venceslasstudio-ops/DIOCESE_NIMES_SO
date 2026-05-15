'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'

type TypeFilter = 'tous' | 'deces' | 'mariage' | 'bapteme'

// ─── icons paths ──────────────────────────────────────────────────────────────
const HeartPath = () => (
  <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />
)
const WaterPath = () => <path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" />
const CrossPath = () => <path d="M12 2v20M5 9h14" />

function FilterIcon({ type }: { type: TypeFilter }) {
  const paths: Record<Exclude<TypeFilter, 'tous'>, React.ReactNode> = {
    mariage: <HeartPath />,
    bapteme: <WaterPath />,
    deces: <CrossPath />,
  }
  if (type === 'tous') return null
  return (
    <svg
      width={12}
      height={12}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[type]}
    </svg>
  )
}

// ─── filter config ────────────────────────────────────────────────────────────
const FILTERS: { value: TypeFilter; label: string }[] = [
  { value: 'tous', label: 'Toutes' },
  { value: 'mariage', label: 'Mariages' },
  { value: 'bapteme', label: 'Baptêmes' },
  { value: 'deces', label: 'Décès' },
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
      const qs = params.toString()
      router.push(qs ? `${pathname}?${qs}` : pathname)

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

  const active = (currentType ?? 'tous') as TypeFilter

  return (
    <div
      role="group"
      aria-label="Filtrer par type"
      style={{
        display: 'flex',
        gap: 6,
        padding: '10px 16px 4px',
        overflowX: 'auto',
        scrollbarWidth: 'none',
        WebkitOverflowScrolling: 'touch',
      }}
    >
      {FILTERS.map(({ value, label }) => {
        const isActive = active === value
        return (
          <button
            key={value}
            type="button"
            onClick={() => {
              setFilter(value)
            }}
            aria-pressed={isActive}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 14px',
              borderRadius: 'var(--r-pill)',
              border: `1px solid ${isActive ? 'var(--c-secondary)' : 'var(--c-border)'}`,
              background: isActive ? 'var(--c-secondary)' : 'var(--c-surface)',
              color: isActive ? 'var(--c-neutral-50, #f4f6f2)' : 'var(--c-text-secondary)',
              fontSize: 13,
              fontWeight: 500,
              cursor: 'pointer',
              whiteSpace: 'nowrap' as const,
              flexShrink: 0,
              minHeight: 36,
              transition: 'background 0.15s, color 0.15s, border-color 0.15s',
            }}
          >
            {value !== 'tous' ? <FilterIcon type={value} /> : null}
            {label}
          </button>
        )
      })}
    </div>
  )
}
