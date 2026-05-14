'use client'

interface StepLegalProps {
  cguVersion: string
  confidentialiteVersion: string
  cguChecked: boolean
  confChecked: boolean
  onSetCgu: (v: boolean) => void
  onSetConf: (v: boolean) => void
  onComplete: () => void
  onPrev: () => void
  loading?: boolean
}

export function OnboardingStepLegal({
  cguVersion,
  confidentialiteVersion,
  cguChecked,
  confChecked,
  onSetCgu,
  onSetConf,
  onComplete,
  onPrev,
  loading = false,
}: StepLegalProps) {
  const canFinish = cguChecked && confChecked

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-semibold text-[var(--color-text-primary)]">
          Quelques règles pour vivre ensemble
        </h2>
        <p className="mt-1 text-sm text-[var(--color-text-primary)]/60">
          Avant de continuer, prends connaissance de nos engagements.
        </p>
      </div>

      <div className="space-y-4">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={cguChecked}
            onChange={(e) => {
              onSetCgu(e.target.checked)
            }}
            aria-required="true"
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-[var(--color-border)] accent-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:outline-none"
          />
          <span className="text-sm leading-relaxed text-[var(--color-text-primary)]/80">
            J&apos;ai lu et j&apos;accepte les{' '}
            <a
              href="/cgu"
              target="_blank"
              rel="noopener noreferrer ugc"
              className="text-[var(--color-primary)] underline-offset-2 hover:underline"
              onClick={(e) => {
                e.stopPropagation()
              }}
            >
              Conditions Générales d&apos;Utilisation
            </a>{' '}
            (version {cguVersion})
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={confChecked}
            onChange={(e) => {
              onSetConf(e.target.checked)
            }}
            aria-required="true"
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-[var(--color-border)] accent-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:outline-none"
          />
          <span className="text-sm leading-relaxed text-[var(--color-text-primary)]/80">
            J&apos;ai lu et j&apos;accepte la{' '}
            <a
              href="/politique-de-confidentialite"
              target="_blank"
              rel="noopener noreferrer ugc"
              className="text-[var(--color-primary)] underline-offset-2 hover:underline"
              onClick={(e) => {
                e.stopPropagation()
              }}
            >
              Politique de Confidentialité
            </a>{' '}
            (version {confidentialiteVersion})
          </span>
        </label>
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onPrev}
          disabled={loading}
          className="h-12 flex-1 rounded-xl border border-[var(--color-border)]/40 bg-transparent text-sm font-medium text-[var(--color-text-primary)] transition hover:bg-[var(--color-border)]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        >
          Précédent
        </button>
        <button
          type="button"
          disabled={!canFinish || loading}
          onClick={onComplete}
          className="h-12 flex-1 rounded-xl bg-[var(--color-primary)] text-sm font-semibold text-[var(--color-background)] transition hover:bg-[var(--color-primary)]/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? 'Enregistrement…' : 'Terminer'}
        </button>
      </div>
    </div>
  )
}
