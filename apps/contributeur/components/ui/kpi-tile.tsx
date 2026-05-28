import type { ReactNode } from 'react'

type KpiTileProps = {
  label: string
  value: string | number
  sub?: string
  accent?: string
  bg?: string
  icon?: ReactNode
}

export function KpiTile({
  label,
  value,
  sub,
  accent = 'var(--c-primary)',
  bg = 'var(--c-surface)',
}: KpiTileProps) {
  return (
    <div
      style={{
        padding: 14,
        background: bg,
        border: '1px solid var(--c-border)',
        borderRadius: 12,
        minWidth: 0,
      }}
    >
      <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 8 }}>
        {label}
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
        <span
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 30,
            fontWeight: 500,
            color: accent,
            lineHeight: 1,
          }}
        >
          {value}
        </span>
        {sub && <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>{sub}</span>}
      </div>
    </div>
  )
}

type TodoCardProps = {
  icon: ReactNode
  count: string | number
  label: string
  urgent?: boolean
  color?: string
}

export function TodoCard({
  icon,
  count,
  label,
  urgent = false,
  color = 'var(--c-primary)',
}: TodoCardProps) {
  return (
    <div
      style={{
        flex: 1,
        padding: 12,
        borderRadius: 14,
        background: urgent ? 'var(--c-warning-bg)' : 'var(--c-surface)',
        border: '1px solid ' + (urgent ? 'rgba(177,75,75,0.25)' : 'var(--c-border)'),
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          marginBottom: 8,
        }}
      >
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            background: urgent ? 'rgba(177,75,75,0.12)' : 'var(--c-sage-soft)',
            color: urgent ? 'var(--c-warning)' : color,
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {icon}
        </div>
        <div
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 26,
            fontWeight: 500,
            color: urgent ? 'var(--c-warning)' : color,
            lineHeight: 1,
          }}
        >
          {count}
        </div>
      </div>
      <div
        style={{
          fontSize: 11,
          fontWeight: 500,
          color: 'var(--c-text)',
          lineHeight: 1.3,
        }}
      >
        {label}
      </div>
    </div>
  )
}
