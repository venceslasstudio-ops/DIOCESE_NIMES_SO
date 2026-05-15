'use client'

import { useAppearance } from '@/components/appearance/appearance-provider'

// ── Canvas-faithful Switch ────────────────────────────────────
function CanvasSwitch({
  on,
  onChange,
  ariaLabel,
}: {
  on: boolean
  onChange: (v: boolean) => void
  ariaLabel: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={ariaLabel}
      onClick={() => {
        onChange(!on)
      }}
      style={{
        width: 40,
        height: 24,
        borderRadius: 9999,
        background: on ? 'var(--c-secondary)' : 'var(--c-neutral-200)',
        position: 'relative',
        border: 'none',
        cursor: 'pointer',
        flexShrink: 0,
        transition: 'background .15s',
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: 2,
          ...(on ? { right: 2 } : { left: 2 }),
          width: 20,
          height: 20,
          borderRadius: '50%',
          background: '#fff',
          boxShadow: 'var(--sh-1)',
        }}
      />
    </button>
  )
}

export function ReducedMotionSection() {
  const { prefs, updatePrefs } = useAppearance()
  // Canvas maps this to a simple boolean toggle: 'always' = on, else = off
  const isOn = prefs.reducedMotion === 'always'

  return (
    <div
      style={{
        display: 'flex',
        padding: '12px 14px',
        borderBottom: '0.5px solid var(--c-divider)',
        alignItems: 'center',
      }}
    >
      <span style={{ flex: 1, fontSize: 13.5 }}>Réduire les mouvements</span>
      <CanvasSwitch
        on={isOn}
        onChange={(v) => {
          updatePrefs({ reducedMotion: v ? 'always' : 'auto' })
        }}
        ariaLabel={`Réduire les mouvements ${isOn ? 'activé' : 'désactivé'}`}
      />
    </div>
  )
}
