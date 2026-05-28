import * as React from 'react'

import { I, type IconName } from './icons'
import { StatusChip, type Status } from './primitives'

// ─────────────────────────────────────────────────────────────
// "À faire" badge card — colored count tile
// ─────────────────────────────────────────────────────────────
export const TodoCard: React.FC<{
  icon: React.ReactNode
  count: string
  label: string
  urgent?: boolean
  color?: string
}> = ({ icon, count, label, urgent = false, color = 'var(--c-primary)' }) => (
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
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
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
    <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--c-text)', lineHeight: 1.3 }}>
      {label}
    </div>
  </div>
)

// ─────────────────────────────────────────────────────────────
// Activity row — list item in dashboard cards
// ─────────────────────────────────────────────────────────────
export const ActivityRow: React.FC<{
  icon: IconName
  title: string
  sub: string
  status?: Status
  time: string
  color?: string
  last?: boolean
}> = ({ icon, title, sub, status, time, color = 'var(--c-primary)', last }) => {
  const Icon = I[icon]
  return (
    <div
      style={{
        display: 'flex',
        gap: 11,
        alignItems: 'center',
        padding: '11px 0',
        borderBottom: last ? 'none' : '1px solid var(--c-border)',
      }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 10,
          background: `${color}1A`,
          color,
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
        }}
      >
        <Icon size={14} />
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
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 3 }}>
          {status ? <StatusChip status={status} /> : null}
          <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>{sub}</span>
        </div>
      </div>
      <span style={{ fontSize: 10, color: 'var(--c-text-mute2)', whiteSpace: 'nowrap' }}>
        {time}
      </span>
    </div>
  )
}
