import React from 'react'

export function WpSyncKpi({
  label,
  value,
  color,
}: {
  label: string
  value: string | number
  color: string
}) {
  return (
    <div
      style={{
        flex: '1 1 200px',
        padding: '16px',
        borderRadius: '8px',
        border: `1px solid ${color}30`,
        backgroundColor: `${color}08`,
      }}
    >
      <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '4px' }}>{label}</div>
      <div style={{ fontSize: '24px', fontWeight: 700, color }}>{value}</div>
    </div>
  )
}
