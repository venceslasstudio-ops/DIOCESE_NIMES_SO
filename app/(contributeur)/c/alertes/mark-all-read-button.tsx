'use client'

import { useRouter } from 'next/navigation'
import * as React from 'react'

import { I } from '@/components/contributeur/icons'

/**
 * Action « Tout marquer lu » de la page Alertes.
 * POST /api/notifications/read-all puis refresh du Server Component.
 */
export function MarkAllReadButton() {
  const router = useRouter()
  const [state, setState] = React.useState<'idle' | 'busy' | 'error'>('idle')

  const onClick = async () => {
    if (state === 'busy') return
    setState('busy')
    try {
      const res = await fetch('/api/notifications/read-all', { method: 'POST' })
      if (!res.ok) throw new Error(`HTTP ${String(res.status)}`)
      setState('idle')
      router.refresh()
    } catch {
      setState('error')
    }
  }

  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-end' }}>
      <button
        type="button"
        onClick={() => void onClick()}
        disabled={state === 'busy'}
        style={{
          height: 32,
          padding: '0 12px',
          borderRadius: 999,
          background: 'var(--c-surface)',
          border: '1px solid var(--c-border)',
          color: 'var(--c-text)',
          fontSize: 11,
          fontWeight: 500,
          fontFamily: 'inherit',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          cursor: 'pointer',
          opacity: state === 'busy' ? 0.6 : 1,
        }}
      >
        <I.check size={12} /> Tout marquer lu
      </button>
      <span role="status" aria-live="polite" style={{ fontSize: 9.5, color: 'var(--c-warning)' }}>
        {state === 'error' ? 'Impossible pour le moment' : ''}
      </span>
    </span>
  )
}
