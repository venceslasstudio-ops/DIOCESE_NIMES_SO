'use client'

import { cn } from '@/lib/utils/cn'
import { paroisseColor } from '../../lib/paroisses/colors'

export interface ParishRadioItem {
  id: number
  slug: string
  nom: string
  couleur: string | null
  adresse: string | null
}

interface ParishRadioListProps {
  items: ParishRadioItem[]
  selectedId: number | null
  onSelect: (id: number) => void
}

export function ParishRadioList({ items, selectedId, onSelect }: ParishRadioListProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Sélectionner votre paroisse principale"
      className="space-y-2"
    >
      {items.map((p) => {
        const selected = selectedId === p.id
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => {
              onSelect(p.id)
            }}
            className={cn(
              'flex min-h-[56px] w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors',
              'focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:outline-none',
              selected
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-text-primary)]'
                : 'border-[var(--color-border)]/40 bg-[var(--color-background)] text-[var(--color-text-primary)]/80 hover:border-[var(--color-primary)]/60',
            )}
          >
            <span
              aria-hidden="true"
              className="block h-3 w-3 shrink-0 rounded-full"
              style={{
                backgroundColor: paroisseColor(p.slug) ?? 'var(--c-border)',
              }}
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate">{p.nom}</span>
              {p.adresse ? (
                <span className="block truncate text-xs text-[var(--color-text-primary)]/50">
                  {p.adresse}
                </span>
              ) : null}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                selected
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]'
                  : 'border-[var(--color-border)]',
              )}
            >
              {selected ? <span className="block h-2 w-2 rounded-full bg-white" /> : null}
            </span>
          </button>
        )
      })}
    </div>
  )
}
