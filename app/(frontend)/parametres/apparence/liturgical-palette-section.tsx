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

interface LiturgicalPaletteSectionProps {
  liturgicalAvailable: boolean
}

export function LiturgicalPaletteSection({ liturgicalAvailable }: LiturgicalPaletteSectionProps) {
  const { prefs, updatePrefs } = useAppearance()
  const isActive = prefs.liturgicalPaletteOpt ? liturgicalAvailable : false

  return (
    <div style={{ display: 'flex', padding: '12px 14px', alignItems: 'center' }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13.5 }}>Suivre la couleur liturgique</div>
        <div style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>
          {liturgicalAvailable
            ? 'Violet en Avent/Carême, blanc à Pâques…'
            : 'Bientôt disponible : Avent, Carême, Pâques…'}
        </div>
      </div>
      <CanvasSwitch
        on={isActive}
        onChange={(v) => {
          if (liturgicalAvailable) updatePrefs({ liturgicalPaletteOpt: v })
        }}
        ariaLabel={`Suivre la couleur liturgique ${prefs.liturgicalPaletteOpt ? 'activé' : 'désactivé'}`}
      />
    </div>
  )
}
