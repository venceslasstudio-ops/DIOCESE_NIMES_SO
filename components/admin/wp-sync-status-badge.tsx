'use client'

import React from 'react'

interface StatusConfig {
  label: string
  color: string
  bg: string
}

const STATUS_CONFIG: Record<string, StatusConfig> = {
  pending: { label: 'En attente', color: '#92400e', bg: '#fef3c7' },
  synced: { label: 'Synchronisé', color: '#065f46', bg: '#d1fae5' },
  failed: { label: 'Échec', color: '#991b1b', bg: '#fee2e2' },
  skipped: { label: 'Ignoré', color: '#6b7280', bg: '#f3f4f6' },
  disabled: { label: 'Désactivé', color: '#6b7280', bg: '#f3f4f6' },
}

const DEFAULT_CONFIG: StatusConfig = { label: 'En attente', color: '#92400e', bg: '#fef3c7' }

export function WpSyncStatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] ?? DEFAULT_CONFIG
  const { label, color, bg } = config

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '4px 10px',
        borderRadius: '9999px',
        fontSize: '12px',
        fontWeight: 600,
        color,
        backgroundColor: bg,
        border: `1px solid ${color}20`,
      }}
    >
      <span
        style={{
          width: '6px',
          height: '6px',
          borderRadius: '50%',
          backgroundColor: color,
        }}
      />
      {label}
    </span>
  )
}
