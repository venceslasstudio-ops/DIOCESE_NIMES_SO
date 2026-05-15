'use client'

import { useAppearance } from '@/components/appearance/appearance-provider'
import type { AppearancePrefs } from '@/lib/appearance/schema'

const DENSITY_OPTIONS: {
  value: AppearancePrefs['density']
  label: string
}[] = [
  { value: 'comfortable', label: 'Standard' },
  { value: 'compact', label: 'Compacte' },
]

export function DensitySection() {
  const { prefs, updatePrefs } = useAppearance()

  return (
    <section aria-labelledby="density-heading">
      <div style={{ padding: '20px 0 8px' }}>
        <span
          id="density-heading"
          style={{
            fontSize: 11,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--c-text-muted)',
          }}
        >
          Densité
        </span>
      </div>

      {/* Segmented control */}
      <div
        role="radiogroup"
        aria-labelledby="density-heading"
        style={{
          display: 'flex',
          padding: 4,
          borderRadius: 'var(--r-pill)',
          background: 'var(--c-neutral-100)',
        }}
      >
        {DENSITY_OPTIONS.map((opt) => {
          const active = prefs.density === opt.value
          return (
            <label
              key={opt.value}
              style={{
                flex: 1,
                cursor: 'pointer',
              }}
            >
              <input
                type="radio"
                name="density"
                value={opt.value}
                checked={active}
                onChange={() => {
                  updatePrefs({ density: opt.value })
                }}
                className="sr-only"
                aria-label={`Densité ${opt.label}`}
              />
              <span
                style={{
                  display: 'block',
                  padding: '10px',
                  borderRadius: 'var(--r-pill)',
                  border: 'none',
                  background: active ? 'var(--c-surface)' : 'transparent',
                  fontWeight: active ? 600 : 400,
                  fontSize: 13,
                  color: active ? 'var(--c-text)' : 'var(--c-text-muted)',
                  boxShadow: active ? 'var(--sh-1)' : 'none',
                  textAlign: 'center',
                  userSelect: 'none',
                }}
              >
                {opt.label}
              </span>
            </label>
          )
        })}
      </div>
    </section>
  )
}
