'use client'

import { useAppearance } from '@/components/appearance/appearance-provider'
import { ThemePreview } from '@/components/appearance/theme-preview'
import type { AppearancePrefs } from '@/lib/appearance/schema'

const THEME_OPTIONS: {
  value: AppearancePrefs['theme']
  label: string
  description: string
}[] = [
  { value: 'light', label: 'Clair', description: 'Fond blanc, texte sombre.' },
  { value: 'dark', label: 'Sombre', description: 'Fond sombre, texte clair.' },
  {
    value: 'auto',
    label: 'Automatique',
    description: "Suit l'apparence de ton appareil.",
  },
]

export function ThemeSection() {
  const { prefs, updatePrefs } = useAppearance()

  return (
    <section aria-labelledby="theme-heading" className="mb-8">
      <h2
        id="theme-heading"
        className="mb-4 text-base font-semibold text-[var(--color-text-primary)]"
      >
        Thème
      </h2>

      <div role="radiogroup" aria-labelledby="theme-heading" className="space-y-2">
        {THEME_OPTIONS.map((opt) => (
          <label
            key={opt.value}
            className={[
              'flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition-colors',
              prefs.theme === opt.value
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
                : 'border-[var(--color-border)]/20 hover:border-[var(--color-border)]/40',
            ].join(' ')}
          >
            <input
              type="radio"
              name="theme"
              value={opt.value}
              checked={prefs.theme === opt.value}
              onChange={() => {
                updatePrefs({ theme: opt.value })
              }}
              className="sr-only"
            />
            <div className="flex-1">
              <p className="text-sm font-medium text-[var(--color-text-primary)]">{opt.label}</p>
              <p className="text-xs text-[var(--color-text-primary)]/60">{opt.description}</p>
            </div>
            <ThemePreview variant={opt.value} />
            {prefs.theme === opt.value ? (
              <div
                aria-hidden="true"
                className="h-4 w-4 rounded-full border-2 border-[var(--color-primary)] bg-[var(--color-primary)]"
              />
            ) : (
              <div
                aria-hidden="true"
                className="h-4 w-4 rounded-full border-2 border-[var(--color-border)]/40"
              />
            )}
          </label>
        ))}
      </div>
    </section>
  )
}
