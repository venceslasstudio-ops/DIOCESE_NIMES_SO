'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useCallback } from 'react'
import { trackEvent } from '../../lib/analytics/plausible'

const TYPES: { value: string; label: string }[] = [
  { value: 'tout', label: 'Tout' },
  { value: 'annonces', label: 'Annonces' },
  { value: 'evenements', label: 'Événements' },
  { value: 'homelies', label: 'Homélies' },
]

export function HomeFeedFilter() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const current = searchParams.get('type') ?? 'tout'

  const handleSelect = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value === 'tout') {
        params.delete('type')
      } else {
        params.set('type', value)
      }
      const qs = params.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })

      trackEvent('Home Feed Filter Changed', { type: value })
    },
    [pathname, router, searchParams],
  )

  return (
    <nav aria-label="Filtrer le contenu" className="flex gap-2 overflow-x-auto pb-1">
      {TYPES.map(({ value, label }) => {
        const isActive = current === value
        return (
          <button
            key={value}
            onClick={() => {
              handleSelect(value)
            }}
            aria-pressed={isActive}
            className={`focus-visible:ring-ring shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none ${
              isActive
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-card-foreground hover:bg-muted'
            }`}
          >
            {label}
          </button>
        )
      })}
    </nav>
  )
}
