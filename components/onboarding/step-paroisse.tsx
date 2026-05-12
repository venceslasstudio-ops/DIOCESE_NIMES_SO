'use client'

import { ParishRadioList, type ParishRadioItem } from './parish-radio-list'

interface StepParoisseProps {
  items: ParishRadioItem[]
  selectedId: number | null
  onSelect: (id: number) => void
  onNext: () => void
  onPrev: () => void
}

export function OnboardingStepParoisse({
  items,
  selectedId,
  onSelect,
  onNext,
  onPrev,
}: StepParoisseProps) {
  const canContinue = selectedId !== null

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-semibold text-[var(--color-text-primary)]">
          Quelle est ta paroisse principale ?
        </h2>
        <p className="mt-1 text-sm text-[var(--color-text-primary)]/60">
          Tu pourras la changer à tout moment. Tu peux aussi suivre les 5 paroisses depuis la page
          d&apos;accueil.
        </p>
      </div>

      <ParishRadioList items={items} selectedId={selectedId} onSelect={onSelect} />

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onPrev}
          className="h-12 flex-1 rounded-xl border border-[var(--color-border)]/40 bg-transparent text-sm font-medium text-[var(--color-text-primary)] transition hover:bg-[var(--color-border)]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        >
          Précédent
        </button>
        <button
          type="button"
          disabled={!canContinue}
          onClick={onNext}
          className="h-12 flex-1 rounded-xl bg-[var(--color-primary)] text-sm font-semibold text-[var(--color-background)] transition hover:bg-[var(--color-primary)]/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Suivant
        </button>
      </div>
    </div>
  )
}
