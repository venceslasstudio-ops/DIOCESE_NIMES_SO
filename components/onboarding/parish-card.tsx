'use client'

import { cn } from '@/lib/utils/cn'

interface ParishCardProps {
  slug: string
  nom: string
  selected: boolean
  onSelect: (slug: string) => void
}

export function ParishCard({ slug, nom, selected, onSelect }: ParishCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={() => {
        onSelect(slug)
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
        className={cn(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
          selected
            ? 'border-[var(--color-primary)] bg-[var(--color-primary)]'
            : 'border-[var(--color-border)]',
        )}
      >
        {selected ? <span className="block h-2 w-2 rounded-full bg-white" /> : null}
      </span>
      {nom}
    </button>
  )
}
