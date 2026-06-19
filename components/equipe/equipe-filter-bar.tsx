'use client'

import React, { memo, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

import { ALL_PAROISSES, useParish } from '@/lib/parish-context'
import { trackEvent } from '@/lib/analytics/plausible'

export type CategoriePastorale = 'pretre' | 'diacre' | 'religieux' | 'eap' | 'laic'

export const CATEGORIE_LABELS: Record<CategoriePastorale | 'tous', string> = {
  tous: 'Tous',
  pretre: 'Prêtres',
  diacre: 'Diacres',
  religieux: 'Religieux/se',
  eap: 'EAP',
  laic: 'Laïcs',
}

export const CATEGORIE_VALUES: (CategoriePastorale | 'tous')[] = [
  'tous',
  'pretre',
  'diacre',
  'religieux',
  'eap',
  'laic',
]

export interface EquipeFilterBarProps {
  activeParoisse: string
  activeCategorie: string
}

function EquipeFilterBarImpl({ activeParoisse, activeCategorie }: EquipeFilterBarProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { paroisses } = useParish()

  const setFilter = useCallback(
    (key: 'paroisse' | 'categorie', value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      params.set(key, value)
      router.replace(`?${params.toString()}`, { scroll: false })
      trackEvent('Equipe Filter Changed', { [key]: value })
    },
    [router, searchParams],
  )

  const paroisseItems = [
    { slug: ALL_PAROISSES, label: 'Toutes' },
    ...paroisses.map((p) => ({
      slug: p.slug,
      label:
        typeof (p as unknown as Record<string, unknown>).nomCourt === 'string'
          ? ((p as unknown as Record<string, unknown>).nomCourt as string)
          : p.nom,
    })),
  ]

  return (
    <div className="sticky top-[64px] z-40 w-full border-b border-[var(--color-border)]/20 bg-[var(--color-background)]/90 backdrop-blur supports-[padding:env(safe-area-inset-top)]:pt-[env(safe-area-inset-top)]">
      <div className="mx-auto max-w-5xl px-4 py-3">
        <fieldset className="flex flex-col gap-3 md:flex-row md:items-center md:gap-6">
          <legend className="sr-only">Filtres de l&apos;équipe</legend>

          <div className="flex items-center gap-2">
            <span className="sr-only" id="paroisse-label">
              Paroisse
            </span>
            <div
              role="radiogroup"
              aria-labelledby="paroisse-label"
              className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {paroisseItems.map((item) => (
                <FilterRadio
                  key={item.slug}
                  name="paroisse"
                  value={item.slug}
                  label={item.label}
                  isActive={activeParoisse === item.slug}
                  onChange={() => {
                    setFilter('paroisse', item.slug)
                  }}
                />
              ))}
            </div>
          </div>

          <div
            className="hidden h-6 w-px bg-[var(--color-border)]/30 md:block"
            aria-hidden="true"
          />

          <div className="flex items-center gap-2">
            <span className="sr-only" id="categorie-label">
              Catégorie
            </span>
            <div
              role="radiogroup"
              aria-labelledby="categorie-label"
              className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {CATEGORIE_VALUES.map((value) => (
                <FilterRadio
                  key={value}
                  name="categorie"
                  value={value}
                  label={CATEGORIE_LABELS[value]}
                  isActive={activeCategorie === value}
                  onChange={() => {
                    setFilter('categorie', value)
                  }}
                />
              ))}
            </div>
          </div>
        </fieldset>
      </div>
    </div>
  )
}

interface FilterRadioProps {
  name: string
  value: string
  label: string
  isActive: boolean
  onChange: () => void
}

function FilterRadio({ name, value, label, isActive, onChange }: FilterRadioProps) {
  return (
    <label
      className={[
        'inline-flex min-h-[44px] shrink-0 cursor-pointer items-center rounded-full border px-4 py-1 text-sm font-medium transition-all duration-150',
        'focus-within:ring-2 focus-within:ring-[var(--focus-ring)] focus-within:outline-none',
        isActive
          ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
          : 'border-[var(--color-border)]/40 text-[var(--color-text-primary)]/80 hover:bg-[var(--color-surface)]/10',
      ].join(' ')}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={isActive}
        onChange={onChange}
        className="sr-only"
      />
      <span>{label}</span>
    </label>
  )
}

export const EquipeFilterBar = memo(EquipeFilterBarImpl)
