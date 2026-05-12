'use client'

import { useAppearance } from '@/components/appearance/appearance-provider'
import type { AppearancePrefs } from '@/lib/appearance/schema'

const MOTION_OPTIONS: {
  value: AppearancePrefs['reducedMotion']
  label: string
  description: string
}[] = [
  {
    value: 'auto',
    label: 'Automatique',
    description:
      'Respecte le réglage de ton système (`prefers-reduced-motion`). Option recommandée.',
  },
  {
    value: 'always',
    label: 'Toujours réduites',
    description:
      'Réduit les animations même si ton système ne le demande pas. Utile si tu es sensible aux mouvements.',
  },
  {
    value: 'never',
    label: 'Jamais réduites',
    description:
      'Ignore le réglage système et conserve toutes les animations. Déconseillé si tu es sensible.',
  },
]

export function ReducedMotionSection() {
  const { prefs, updatePrefs } = useAppearance()

  return (
    <section aria-labelledby="reduced-motion-heading" className="mb-8">
      <h2
        id="reduced-motion-heading"
        className="mb-4 text-base font-semibold text-[var(--color-text-primary)]"
      >
        Animations
      </h2>

      <div role="radiogroup" aria-labelledby="reduced-motion-heading" className="space-y-2">
        {MOTION_OPTIONS.map((opt) => (
          <>
            {/* eslint-disable-next-line jsx-a11y/label-has-associated-control */}
            <label
              htmlFor={`reduced-motion-${opt.value}`}
              className={[
                'flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors',
                prefs.reducedMotion === opt.value
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
                  : 'border-[var(--color-border)]/20 hover:border-[var(--color-border)]/40',
              ].join(' ')}
            >
              <div className="mt-0.5 shrink-0">
                <input
                  id={`reduced-motion-${opt.value}`}
                  type="radio"
                  name="reducedMotion"
                  value={opt.value}
                  checked={prefs.reducedMotion === opt.value}
                  onChange={() => {
                    updatePrefs({ reducedMotion: opt.value })
                  }}
                  className="h-4 w-4 accent-[var(--color-primary)]"
                  aria-describedby={`reduced-motion-desc-${opt.value}`}
                />
              </div>
              <div>
                <p className="text-sm font-medium text-[var(--color-text-primary)]">{opt.label}</p>
                <p
                  id={`reduced-motion-desc-${opt.value}`}
                  className="mt-0.5 text-xs text-[var(--color-text-primary)]/60"
                >
                  {opt.description}
                </p>
              </div>
            </label>
          </>
        ))}
      </div>
    </section>
  )
}
