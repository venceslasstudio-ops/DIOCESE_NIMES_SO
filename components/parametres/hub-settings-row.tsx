import Link from 'next/link'

/* ─── Inline SVG icon paths (subset used in settings hub) ─── */
const ICON_PATHS: Record<string, React.ReactNode> = {
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
    </>
  ),
  bell: (
    <>
      <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 0 0 0 18 2 2 0 0 0 2-2 1.5 1.5 0 0 1 1.5-1.5h2A3.5 3.5 0 0 0 21 14a9 9 0 0 0-9-11z" />
      <circle cx="7.5" cy="11" r="1.2" fill="currentColor" />
      <circle cx="9.5" cy="7" r="1.2" fill="currentColor" />
      <circle cx="14.5" cy="7" r="1.2" fill="currentColor" />
      <circle cx="17" cy="11" r="1.2" fill="currentColor" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 9h18M8 3v4M16 3v4" />
    </>
  ),
  shield: <path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z" />,
  verified: (
    <>
      <path d="m12 3 2.4 1.8 3 .2.2 3L19.4 10 17.6 12.4l.2 3-3 .2L12 17.4 9.6 15.6l-3-.2-.2-3L4.6 10l1.8-2.4-.2-3 3-.2z" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  briefcase: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v.5M12 11v6" />
    </>
  ),
  chatBubble: <path d="M21 12a8 8 0 0 1-12 7l-5 1 1.5-4.5A8 8 0 1 1 21 12z" />,
  book: (
    <>
      <path d="M4 4h7a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H4z" />
      <path d="M20 4h-7a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h8z" />
    </>
  ),
}

interface HubSettingsRowProps {
  href: string
  iconName: keyof typeof ICON_PATHS
  iconColor: string
  label: string
  badge?: string
  last?: boolean
}

export function HubSettingsRow({
  href,
  iconName,
  iconColor,
  label,
  badge,
  last = false,
}: HubSettingsRowProps) {
  return (
    <Link
      href={href}
      prefetch
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '12px 14px',
        minHeight: 50,
        borderBottom: last ? 'none' : '0.5px solid var(--c-divider)',
        textDecoration: 'none',
        color: 'inherit',
      }}
    >
      {/* Icon bubble */}
      <div
        aria-hidden="true"
        style={{
          width: 30,
          height: 30,
          borderRadius: 'var(--r-2)',
          background: `color-mix(in srgb, ${iconColor} 14%, transparent)`,
          color: iconColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <svg
          width={16}
          height={16}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {ICON_PATHS[iconName]}
        </svg>
      </div>

      {/* Label */}
      <div style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>{label}</div>

      {/* Badge */}
      {badge ? <span style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}>{badge}</span> : null}

      {/* Chevron right */}
      <svg
        width={14}
        height={14}
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--c-text-faint)"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m9 6 6 6-6 6" />
      </svg>
    </Link>
  )
}
