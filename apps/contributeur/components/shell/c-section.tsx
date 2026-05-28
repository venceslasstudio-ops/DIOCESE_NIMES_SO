import type { ReactNode } from 'react'
import Link from 'next/link'

type CSecHProps = {
  title: string
  action?: string
  href?: string
}

export function CSecH({ title, action, href }: CSecHProps) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        padding: '20px 16px 10px',
      }}
    >
      <div
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 18,
          fontWeight: 500,
          letterSpacing: '-0.01em',
        }}
      >
        {title}
      </div>
      {action &&
        (href ? (
          <Link
            href={href}
            style={{
              fontSize: 11,
              fontWeight: 500,
              color: 'var(--c-primary)',
              textDecoration: 'none',
            }}
          >
            {action}
          </Link>
        ) : (
          <div
            style={{
              fontSize: 11,
              fontWeight: 500,
              color: 'var(--c-primary)',
            }}
          >
            {action}
          </div>
        ))}
    </div>
  )
}

type StickyBarProps = {
  left?: ReactNode
  center?: ReactNode
  right?: ReactNode
  /**
   * When true (default in app shell), the StickyBar sits ABOVE the bottom
   * navbar (64px nav + 10px gap = 84px). Set to false on auth pages where
   * there is no bottom navbar.
   */
  aboveNav?: boolean
}

export function StickyBar({ left, center, right, aboveNav = true }: StickyBarProps) {
  return (
    <div
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: aboveNav ? 84 : 0,
        padding: aboveNav ? '14px 14px 16px' : '12px 14px 26px',
        background:
          'linear-gradient(180deg, rgba(244,239,231,0) 0%, rgba(244,239,231,0.92) 35%, var(--c-bg) 70%, var(--c-bg) 100%)',
        display: 'flex',
        gap: 8,
        alignItems: 'center',
        zIndex: 19,
        maxWidth: 480,
        margin: '0 auto',
      }}
    >
      {left}
      {center && (
        <div
          style={{
            flex: 1,
            textAlign: 'center',
            fontSize: 10.5,
            color: 'var(--c-text-muted)',
          }}
        >
          {center}
        </div>
      )}
      {!center && <div style={{ flex: 1 }} />}
      {right}
    </div>
  )
}

type ActivityRowProps = {
  icon: ReactNode
  title: string
  sub?: string
  status?: ReactNode
  time?: string
  color?: string
  href?: string
}

export function ActivityRow({
  icon,
  title,
  sub,
  status,
  time,
  color = 'var(--c-primary)',
  href,
}: ActivityRowProps) {
  const content = (
    <div
      style={{
        display: 'flex',
        gap: 11,
        alignItems: 'center',
        padding: '11px 0',
        borderBottom: '1px solid var(--c-border)',
      }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 10,
          background: `color-mix(in srgb, ${color} 10%, transparent)`,
          color,
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: 12.5,
            fontWeight: 500,
            lineHeight: 1.2,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {title}
        </div>
        <div
          style={{
            display: 'flex',
            gap: 6,
            alignItems: 'center',
            marginTop: 3,
          }}
        >
          {status}
          {sub && <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>{sub}</span>}
        </div>
      </div>
      {time && (
        <span
          style={{
            fontSize: 10,
            color: 'var(--c-text-mute2)',
            whiteSpace: 'nowrap',
          }}
        >
          {time}
        </span>
      )}
    </div>
  )
  if (href) {
    return (
      <Link href={href} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
        {content}
      </Link>
    )
  }
  return content
}
