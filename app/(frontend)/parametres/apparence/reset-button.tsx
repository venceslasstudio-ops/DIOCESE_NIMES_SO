'use client'

import { useState } from 'react'
import { RotateCcw } from 'lucide-react'

import { useAppearance } from '@/components/appearance/appearance-provider'
import { APPEARANCE_DEFAULTS } from '@/lib/appearance/schema'

export function ResetButton() {
  const { updatePrefs } = useAppearance()
  const [confirming, setConfirming] = useState(false)

  function handleReset() {
    if (!confirming) {
      setConfirming(true)
      return
    }
    updatePrefs({
      theme: APPEARANCE_DEFAULTS.theme,
      textSize: APPEARANCE_DEFAULTS.textSize,
      density: APPEARANCE_DEFAULTS.density,
      reducedMotion: APPEARANCE_DEFAULTS.reducedMotion,
      liturgicalPaletteOpt: APPEARANCE_DEFAULTS.liturgicalPaletteOpt,
    })
    setConfirming(false)
  }

  function handleCancel() {
    setConfirming(false)
  }

  if (confirming) {
    return (
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-[var(--color-text-primary)]/70" role="status" aria-live="polite">
          Confirmer la réinitialisation de toutes les préférences d&apos;apparence ?
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCancel}
            className="rounded-lg border border-[var(--color-border)]/30 px-4 py-2 text-sm text-[var(--color-text-primary)]/70 transition-colors hover:border-[var(--color-border)]/60"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg bg-[var(--color-primary)]/20 px-4 py-2 text-sm font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)]/30"
          >
            Réinitialiser
          </button>
        </div>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={handleReset}
      className="inline-flex items-center gap-2 text-sm text-[var(--color-text-primary)]/50 transition-colors hover:text-[var(--color-text-primary)]/80"
    >
      <RotateCcw size={14} aria-hidden="true" />
      Réinitialiser l&apos;apparence
    </button>
  )
}
