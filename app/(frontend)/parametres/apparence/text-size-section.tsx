'use client'

import { useAppearance } from '@/components/appearance/appearance-provider'
import type { AppearancePrefs } from '@/lib/appearance/schema'

const TEXT_SIZES: AppearancePrefs['textSize'][] = [16, 18, 20, 22]

// Mapping: step index 0–3 → fill % (0%, 33%, 66%, 100%)
const STEP_FILL = [0, 33, 66, 100]

export function TextSizeSection() {
  const { prefs, updatePrefs } = useAppearance()

  const stepIdx = TEXT_SIZES.indexOf(prefs.textSize)
  const fillPct = STEP_FILL[stepIdx] ?? 33
  const handleLeft = fillPct === 0 ? 0 : fillPct

  return (
    <section aria-labelledby="text-size-heading">
      <div style={{ padding: '20px 0 8px' }}>
        <span
          id="text-size-heading"
          style={{
            fontSize: 11,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--c-text-muted)',
          }}
        >
          Taille du texte
        </span>
      </div>

      <div
        className="card"
        style={{ padding: 16, borderRadius: 'var(--r-3)' }}
        aria-live="polite"
        aria-label="Prévisualisation de la taille du texte"
      >
        {/* Preview citation */}
        <p
          style={{
            fontSize: prefs.textSize,
            lineHeight: 1.5,
            fontFamily: 'var(--ff-display)',
            color: 'var(--c-text)',
            margin: 0,
          }}
        >
          « Demeurez en moi, et moi en vous. » · Jn 15, 4
        </p>

        {/* Slider track */}
        <div
          style={{
            marginTop: 16,
            position: 'relative',
            height: 4,
            borderRadius: 2,
            background: 'var(--c-neutral-200)',
          }}
          role="none"
        >
          {/* Fill */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: `${fillPct.toString()}%`,
              height: '100%',
              borderRadius: 2,
              background: 'var(--c-secondary)',
            }}
          />
          {/* Handle */}
          {fillPct > 0 ? (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: `${handleLeft.toString()}%`,
                top: -8,
                width: 20,
                height: 20,
                borderRadius: 10,
                background: 'var(--c-secondary)',
                transform: 'translateX(-10px)',
                boxShadow: 'var(--sh-2)',
              }}
            />
          ) : null}
        </div>

        {/* Step buttons acting as slider stops */}
        <div
          role="radiogroup"
          aria-labelledby="text-size-heading"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: 10,
          }}
        >
          {TEXT_SIZES.map((size) => (
            <label key={size} style={{ cursor: 'pointer' }}>
              <input
                type="radio"
                name="textSize"
                value={size}
                checked={prefs.textSize === size}
                onChange={() => {
                  updatePrefs({ textSize: size })
                }}
                className="sr-only"
                aria-label={`${size.toString()} pixels`}
              />
              <span
                style={{
                  fontSize: size === 16 ? 12 : size === 18 ? 14 : size === 20 ? 16 : 18,
                  color: prefs.textSize === size ? 'var(--c-text)' : 'var(--c-text-muted)',
                  fontWeight: prefs.textSize === size ? 600 : 400,
                }}
                aria-hidden="true"
              >
                A
              </span>
            </label>
          ))}
        </div>

        {/* Current size label */}
        <div
          style={{
            textAlign: 'center',
            fontSize: 11,
            color: 'var(--c-text-muted)',
            marginTop: 4,
          }}
        >
          <span style={{ fontWeight: 600, color: 'var(--c-text)' }}>{prefs.textSize} px</span>
        </div>
      </div>
    </section>
  )
}
