'use client'

import { useAppearance } from '@/components/appearance/appearance-provider'
import type { AppearancePrefs } from '@/lib/appearance/schema'

const TEXT_SIZE_OPTIONS: {
  value: AppearancePrefs['textSize']
  label: string
}[] = [
  { value: 16, label: 'Standard' },
  { value: 18, label: 'Confort' },
  { value: 20, label: 'Large' },
  { value: 22, label: 'Extra-large' },
]

const PREVIEW_TEXT =
  'Évangile selon Saint Jean — Au commencement était le Verbe, et le Verbe était auprès de Dieu.'

export function TextSizeSection() {
  const { prefs, updatePrefs } = useAppearance()

  return (
    <section aria-labelledby="text-size-heading" className="mb-8">
      <h2
        id="text-size-heading"
        className="mb-4 text-base font-semibold text-[var(--color-text-primary)]"
      >
        Taille du texte
      </h2>

      {/* Preview */}
      <div
        className="mb-4 rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/5 p-4"
        aria-live="polite"
        aria-label="Prévisualisation de la taille du texte"
      >
        <p
          className="leading-relaxed text-[var(--color-text-primary)]/80 italic"
          style={{ fontSize: prefs.textSize }}
        >
          &ldquo;{PREVIEW_TEXT}&rdquo;
        </p>
      </div>

      <div
        role="radiogroup"
        aria-labelledby="text-size-heading"
        className="grid grid-cols-2 gap-2 md:grid-cols-4"
      >
        {TEXT_SIZE_OPTIONS.map((opt) => (
          <label
            key={opt.value}
            className={[
              'flex cursor-pointer flex-col items-center gap-1 rounded-xl border p-3 transition-colors',
              prefs.textSize === opt.value
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
                : 'border-[var(--color-border)]/20 hover:border-[var(--color-border)]/40',
            ].join(' ')}
          >
            <input
              type="radio"
              name="textSize"
              value={opt.value}
              checked={prefs.textSize === opt.value}
              onChange={() => {
                updatePrefs({ textSize: opt.value })
              }}
              className="sr-only"
            />
            <span
              className="font-medium text-[var(--color-text-primary)]"
              style={{ fontSize: opt.value }}
            >
              Aa
            </span>
            <span className="text-xs text-[var(--color-text-primary)]/60">{opt.label}</span>
            <span className="text-xs text-[var(--color-text-primary)]/40">{opt.value}px</span>
          </label>
        ))}
      </div>
    </section>
  )
}
