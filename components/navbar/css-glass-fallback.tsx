import type { CSSProperties } from 'react'

/**
 * Fallback CSS pur — utilisé par les appareils sans WebGL ou GPU faible.
 * Deux couches radial-gradient animées en translate + une couche de
 * lumière directionnelle, le tout en mix-blend-mode overlay pour
 * simuler la réfraction du WebGL sans dépendre du GPU.
 *
 * Server Component (zero JS). Animation désactivée par
 * `prefers-reduced-motion` via `motion-safe`.
 */
export function CssGlassFallback() {
  const baseLayer: CSSProperties = {
    position: 'absolute',
    inset: 0,
    borderRadius: 'inherit',
    pointerEvents: 'none',
    mixBlendMode: 'overlay',
    willChange: 'transform, opacity',
  }
  return (
    <>
      <style>{cssKeyframes}</style>

      {/* Couche 1 — highlight chaud qui dérive en diagonale lente */}
      <div
        aria-hidden="true"
        className="motion-safe:[animation-name:navbar-glass-drift-1]"
        style={{
          ...baseLayer,
          background:
            'radial-gradient(120% 220% at 20% 30%, rgba(255,255,255,0.55), rgba(255,255,255,0) 60%)',
          animationDuration: '14s',
          animationTimingFunction: 'ease-in-out',
          animationIterationCount: 'infinite',
          animationDirection: 'alternate',
        }}
      />

      {/* Couche 2 — tint paroisse plus froid qui dérive dans l'autre sens */}
      <div
        aria-hidden="true"
        className="motion-safe:[animation-name:navbar-glass-drift-2]"
        style={{
          ...baseLayer,
          background:
            'radial-gradient(140% 240% at 80% 70%, rgba(122,158,126,0.35), rgba(122,158,126,0) 55%)',
          animationDuration: '18s',
          animationTimingFunction: 'ease-in-out',
          animationIterationCount: 'infinite',
          animationDirection: 'alternate',
        }}
      />

      {/* Couche 3 — léger spec sweep horizontal qui pulse */}
      <div
        aria-hidden="true"
        className="motion-safe:[animation-name:navbar-glass-pulse]"
        style={{
          ...baseLayer,
          background:
            'linear-gradient(90deg, transparent 30%, rgba(255,255,255,0.18) 50%, transparent 70%)',
          mixBlendMode: 'screen',
          opacity: 0.6,
          animationDuration: '9s',
          animationTimingFunction: 'ease-in-out',
          animationIterationCount: 'infinite',
        }}
      />
    </>
  )
}

const cssKeyframes = `
@keyframes navbar-glass-drift-1 {
  0%   { transform: translate3d(-6%, -3%, 0) scale(1.05); opacity: 0.75; }
  100% { transform: translate3d(6%, 4%, 0) scale(1.10); opacity: 1; }
}
@keyframes navbar-glass-drift-2 {
  0%   { transform: translate3d(5%, 4%, 0) scale(1.10); opacity: 0.55; }
  100% { transform: translate3d(-5%, -3%, 0) scale(1.05); opacity: 0.85; }
}
@keyframes navbar-glass-pulse {
  0%, 100% { opacity: 0.25; transform: translate3d(-20%, 0, 0); }
  50%      { opacity: 0.65; transform: translate3d(20%, 0, 0); }
}
`
