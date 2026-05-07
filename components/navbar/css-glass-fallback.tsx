import type { CSSProperties } from 'react'

/**
 * Fallback CSS pur — utilise par les appareils sans WebGL ou GPU faible.
 * Backdrop-filter + gradient subtil. Server Component (zero JS).
 */
export function CssGlassFallback() {
  const style: CSSProperties = {
    backdropFilter: 'blur(20px) saturate(180%)',
    WebkitBackdropFilter: 'blur(20px) saturate(180%)',
    background:
      'linear-gradient(135deg, rgba(122,158,126,0.12), rgba(74,99,77,0.05))',
  }
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 motion-safe:animate-pulse [animation-duration:8s]"
      style={style}
    />
  )
}
