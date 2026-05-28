type LogoProps = {
  size?: number
}

/**
 * Diocese logo — Mindful Moments mark with sage circle + cross.
 * Inline SVG (no asset to ship) — bundled in client JS.
 */
export function Logo({ size = 32 }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      style={{ display: 'block', flexShrink: 0 }}
      aria-label="Diocèse de Nîmes Sud-Ouest"
      role="img"
    >
      <circle cx="20" cy="20" r="18" fill="var(--c-sage-soft)" />
      <circle
        cx="20"
        cy="20"
        r="18"
        fill="none"
        stroke="var(--c-primary)"
        strokeWidth="1.2"
        opacity="0.6"
      />
      <path
        d="M20 10 L20 30 M14 16 L26 16"
        stroke="var(--c-primary)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="20" cy="20" r="2" fill="var(--c-or)" />
    </svg>
  )
}
