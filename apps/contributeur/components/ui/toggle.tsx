type ToggleProps = {
  on?: boolean
  small?: boolean
  ariaLabel?: string
}

/**
 * Visual toggle. Mock-only (no state) — wiring lands with auth/forms later.
 * Use inside forms/lists where we just need the visual.
 */
export function Toggle({ on = false, small = false, ariaLabel }: ToggleProps) {
  const w = small ? 30 : 38
  const h = small ? 18 : 22
  const knob = small ? 14 : 18
  return (
    <span
      role="switch"
      aria-checked={on}
      aria-label={ariaLabel}
      style={{
        position: 'relative',
        display: 'inline-block',
        width: w,
        height: h,
        borderRadius: 9999,
        background: on ? 'var(--c-primary)' : 'var(--c-border-2)',
        transition: 'background 0.15s ease',
        flexShrink: 0,
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: (h - knob) / 2,
          left: on ? w - knob - (h - knob) / 2 : (h - knob) / 2,
          width: knob,
          height: knob,
          borderRadius: '50%',
          background: '#fff',
          boxShadow: '0 1px 3px rgba(0,0,0,0.25)',
          transition: 'left 0.15s ease',
        }}
      />
    </span>
  )
}
