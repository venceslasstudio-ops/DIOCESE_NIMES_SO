'use client'

import { useRouter } from 'next/navigation'
import * as React from 'react'

import { toast } from '@heroui/react'

import { I } from '@/components/contributeur/icons'

/**
 * Action « Tout marquer lu » de la page Alertes (M11).
 * Optimiste : masque immédiatement les pastilles non-lues côté DOM, puis
 * POST /api/notifications/read-all. En cas d'échec, rollback + toast.
 */
export function MarkAllReadButton() {
  const router = useRouter()
  const [state, setState] = React.useState<'idle' | 'busy'>('idle')

  const onClick = async () => {
    if (state === 'busy') return
    setState('busy')
    // Optimiste : retire les pastilles (data-unread-dot) sans attendre.
    const dots = Array.from(document.querySelectorAll<HTMLElement>('[data-unread-dot]'))
    dots.forEach((d) => {
      d.style.opacity = '0'
    })
    try {
      const res = await fetch('/api/notifications/read-all', { method: 'POST' })
      if (!res.ok) throw new Error(`HTTP ${String(res.status)}`)
      toast.success('Toutes les alertes sont marquées comme lues')
      router.refresh()
    } catch {
      // Rollback visuel + message non bloquant.
      dots.forEach((d) => {
        d.style.opacity = ''
      })
      toast.danger('Impossible de tout marquer lu pour le moment. Réessayez.')
    } finally {
      setState('idle')
    }
  }

  return (
    <button
      type="button"
      onClick={() => void onClick()}
      disabled={state === 'busy'}
      style={{
        height: 36,
        padding: '0 14px',
        borderRadius: 999,
        background: 'var(--c-surface)',
        border: '1px solid var(--c-border)',
        color: 'var(--c-text)',
        fontSize: 12,
        fontWeight: 500,
        fontFamily: 'inherit',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        cursor: 'pointer',
        opacity: state === 'busy' ? 0.6 : 1,
      }}
    >
      <I.check size={13} /> Tout marquer lu
    </button>
  )
}
