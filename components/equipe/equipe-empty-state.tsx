'use client'

import React, { memo } from 'react'
import { Search } from 'lucide-react'

export interface EquipeEmptyStateProps {
  onClear: () => void
}

function EquipeEmptyStateImpl({ onClear }: EquipeEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <Search className="mb-4 h-10 w-10 text-[var(--color-text-primary)]/30" aria-hidden="true" />
      <h2 className="mb-2 text-lg font-semibold text-[var(--color-text-primary)]">
        Aucun membre ne correspond à vos critères
      </h2>
      <p className="mb-6 max-w-xs text-sm text-[var(--color-text-primary)]/60">
        Essayez de changer le filtre paroisse ou catégorie pour voir plus de résultats.
      </p>
      <button
        type="button"
        onClick={onClear}
        className="rounded-md bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--color-secondary)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
      >
        Réinitialiser les filtres
      </button>
    </div>
  )
}

export const EquipeEmptyState = memo(EquipeEmptyStateImpl)
