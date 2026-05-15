'use client'

import { useAppearance } from '@/components/appearance/appearance-provider'
import type { AppearancePrefs } from '@/lib/appearance/schema'

const THEME_OPTIONS: {
  value: AppearancePrefs['theme']
  label: string
  bg: string
  icon: 'sun' | 'moon' | 'auto'
}[] = [
  { value: 'light', label: 'Clair', bg: '#FCFCFA', icon: 'sun' },
  { value: 'dark', label: 'Sombre', bg: '#1F2421', icon: 'moon' },
  {
    value: 'auto',
    label: 'Auto',
    bg: 'linear-gradient(135deg, #fff 50%, #1F2421 50%)',
    icon: 'auto',
  },
]

function SunIcon() {
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4 12H2M22 12h-2m-2.8-7.2-1.4 1.4M6.2 17.8l-1.4 1.4M4.8 4.8l1.4 1.4m11.6 11.6 1.4 1.4" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="white"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 14.5A8 8 0 1 1 9.5 4a6 6 0 0 0 10.5 10.5z" />
    </svg>
  )
}

export function ThemeSection() {
  const { prefs, updatePrefs } = useAppearance()

  return (
    <section aria-labelledby="theme-heading">
      <div style={{ padding: '20px 0 8px' }}>
        <span
          id="theme-heading"
          style={{
            fontSize: 11,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--c-text-muted)',
          }}
        >
          Thème
        </span>
      </div>

      <div
        role="radiogroup"
        aria-labelledby="theme-heading"
        style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}
      >
        {THEME_OPTIONS.map((opt) => {
          const sel = prefs.theme === opt.value
          return (
            <label
              key={opt.value}
              style={{
                padding: 4,
                borderRadius: 'var(--r-3)',
                background: sel ? 'var(--c-secondary)' : 'transparent',
                border: sel ? 'none' : '1px solid var(--c-border)',
                cursor: 'pointer',
                display: 'block',
              }}
            >
              <input
                type="radio"
                name="theme"
                value={opt.value}
                checked={sel}
                onChange={() => {
                  updatePrefs({ theme: opt.value })
                }}
                className="sr-only"
                aria-label={`Thème ${opt.label}`}
              />
              <div
                style={{
                  height: 80,
                  borderRadius: 'var(--r-2)',
                  background: opt.bg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: opt.icon === 'moon' ? '#fff' : 'var(--c-text)',
                }}
                aria-hidden="true"
              >
                {opt.icon === 'sun' ? (
                  <SunIcon />
                ) : opt.icon === 'moon' ? (
                  <MoonIcon />
                ) : (
                  <span style={{ fontSize: 18, fontWeight: 600 }}>A</span>
                )}
              </div>
              <div
                style={{
                  textAlign: 'center',
                  padding: '8px 0',
                  fontSize: 13,
                  fontWeight: 600,
                  color: sel ? '#fff' : 'var(--c-text)',
                }}
              >
                {opt.label}
              </div>
            </label>
          )
        })}
      </div>
    </section>
  )
}
