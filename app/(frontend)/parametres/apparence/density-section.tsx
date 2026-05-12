'use client'

import { useAppearance } from '@/components/appearance/appearance-provider'
import type { AppearancePrefs } from '@/lib/appearance/schema'

const DENSITY_OPTIONS: {
  value: AppearancePrefs['density']
  label: string
  description: string
  padding: string
  itemHeight: string
}[] = [
  {
    value: 'comfortable',
    label: 'Confort',
    description: 'Espacement généreux, lecture aisée.',
    padding: 'p-4',
    itemHeight: 'h-14',
  },
  {
    value: 'compact',
    label: 'Compact',
    description: 'Plus dense, idéal pour lire des listes longues.',
    padding: 'p-2',
    itemHeight: 'h-11',
  },
]

const PREVIEW_ITEMS = ['Annonce de la paroisse', 'Homélie du dimanche', 'Événement communautaire']

export function DensitySection() {
  const { prefs, updatePrefs } = useAppearance()

  return (
    <section aria-labelledby="density-heading" className="mb-8">
      <h2
        id="density-heading"
        className="mb-4 text-base font-semibold text-[var(--color-text-primary)]"
      >
        Densité d&apos;affichage
      </h2>

      <div
        role="radiogroup"
        aria-labelledby="density-heading"
        className="grid grid-cols-1 gap-3 md:grid-cols-2"
      >
        {DENSITY_OPTIONS.map((opt) => (
          <label
            key={opt.value}
            className={[
              'cursor-pointer rounded-xl border transition-colors',
              prefs.density === opt.value
                ? 'border-[var(--color-primary)]'
                : 'border-[var(--color-border)]/20 hover:border-[var(--color-border)]/40',
            ].join(' ')}
          >
            <input
              type="radio"
              name="density"
              value={opt.value}
              checked={prefs.density === opt.value}
              onChange={() => {
                updatePrefs({ density: opt.value })
              }}
              className="sr-only"
            />
            <div className={opt.padding}>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium text-[var(--color-text-primary)]">
                  {opt.label}
                </span>
                {prefs.density === opt.value ? (
                  <div
                    aria-hidden="true"
                    className="h-3 w-3 rounded-full bg-[var(--color-primary)]"
                  />
                ) : null}
              </div>
              <p className="mb-3 text-xs text-[var(--color-text-primary)]/60">{opt.description}</p>
              {/* Preview items */}
              <div
                aria-hidden="true"
                className="space-y-1 rounded-lg border border-[var(--color-border)]/10 bg-[var(--color-background)]/30"
              >
                {PREVIEW_ITEMS.map((item) => (
                  <div
                    key={item}
                    className={[
                      'flex items-center border-b border-[var(--color-border)]/10 last:border-0',
                      opt.padding,
                      opt.itemHeight,
                    ].join(' ')}
                  >
                    <div className="mr-2 h-2 w-2 shrink-0 rounded-full bg-[var(--color-primary)]/40" />
                    <span className="truncate text-xs text-[var(--color-text-primary)]/60">
                      {item}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </label>
        ))}
      </div>
    </section>
  )
}
