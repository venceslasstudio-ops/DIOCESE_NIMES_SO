'use client'

import { useCallback } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

interface ParoisseOption {
  slug: string
  nom: string
}

interface ParishSelectorMiniProps {
  paroisses: ParoisseOption[]
  selectedSlug?: string | null
}

export function ParishSelectorMini({ paroisses, selectedSlug }: ParishSelectorMiniProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const handleChange = useCallback(
    (slug: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (slug) {
        params.set('paroisse', slug)
      } else {
        params.delete('paroisse')
      }
      const qs = params.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [pathname, router, searchParams],
  )

  return (
    <div className="rounded-lg border border-[var(--color-border)]/40 bg-[var(--color-surface)] p-4">
      <label
        htmlFor="parish-select-mini"
        className="text-sm font-medium text-[var(--color-text-primary)]"
      >
        {selectedSlug ? 'Paroisse sélectionnée' : 'Choisis ta paroisse pour adapter les contacts'}
      </label>
      <select
        id="parish-select-mini"
        value={selectedSlug ?? ''}
        onChange={(e) => {
          handleChange(e.target.value)
        }}
        className="mt-2 block w-full rounded-md border border-[var(--color-border)]/50 bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] focus:outline-none"
      >
        <option value="">-- Sélectionner --</option>
        {paroisses.map((p) => (
          <option key={p.slug} value={p.slug}>
            {p.nom}
          </option>
        ))}
      </select>
    </div>
  )
}
