function CrossSunIcon() {
  return (
    <svg viewBox="0 0 120 120" fill="none" aria-hidden="true" className="mx-auto h-24 w-24">
      <circle cx="60" cy="60" r="50" fill="var(--color-primary)" opacity="0.12" />
      <path
        d="M60 25v70M25 60h70"
        stroke="var(--color-primary)"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle cx="60" cy="60" r="14" fill="var(--color-primary)" opacity="0.25" />
    </svg>
  )
}

interface StepValeurProps {
  onNext: () => void
}

export function OnboardingStepValeur({ onNext }: StepValeurProps) {
  return (
    <div className="space-y-6">
      <CrossSunIcon />
      <div className="text-center">
        <h2 className="font-display text-[28px] leading-tight font-semibold text-[var(--color-text-primary)] md:text-4xl">
          Bienvenue dans la paroisse Nîmes Sud-Ouest
        </h2>
        <p className="mt-2 text-[15px] text-[var(--color-text-primary)]/70">
          Ta paroisse à portée de main : annonces, prière, événements, communauté.
        </p>
      </div>

      <ul className="space-y-3">
        <li className="flex items-center gap-3 text-sm text-[var(--color-text-primary)]/80">
          <span aria-hidden="true" className="text-lg">
            📿
          </span>
          Lectures du jour, homélies, intentions
        </li>
        <li className="flex items-center gap-3 text-sm text-[var(--color-text-primary)]/80">
          <span aria-hidden="true" className="text-lg">
            📅
          </span>
          Calendrier, événements, inscriptions
        </li>
        <li className="flex items-center gap-3 text-sm text-[var(--color-text-primary)]/80">
          <span aria-hidden="true" className="text-lg">
            🔔
          </span>
          Notifications de ta paroisse uniquement
        </li>
      </ul>

      <button
        type="button"
        onClick={onNext}
        className="h-12 w-full rounded-xl bg-[var(--color-primary)] text-[15px] font-semibold text-[var(--color-background)] transition hover:bg-[var(--color-primary)]/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
      >
        Suivant
      </button>
    </div>
  )
}
