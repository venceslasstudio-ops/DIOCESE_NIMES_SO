'use client'

import { useEffect, useState } from 'react'

import type { AutoSaveState } from '@/lib/forms/use-auto-save'

interface SaveIndicatorProps {
  state: AutoSaveState
}

export function SaveIndicator({ state }: SaveIndicatorProps) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (state === 'saved') {
      setVisible(true)
      const t = setTimeout(() => {
        setVisible(false)
      }, 2000)
      return () => {
        clearTimeout(t)
      }
    }
    if (state === 'error') {
      setVisible(true)
    }
    if (state === 'idle' || state === 'saving') {
      setVisible(true)
    }
  }, [state])

  const label =
    state === 'idle'
      ? ''
      : state === 'saving'
        ? 'Enregistrement...'
        : state === 'saved'
          ? 'Modifications enregistrées'
          : "Erreur lors de l'enregistrement"

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={[
        'text-xs transition-opacity',
        visible ? 'opacity-100' : 'opacity-0',
        state === 'error' ? 'text-red-500' : 'text-[var(--color-text-primary)]/50',
        'motion-reduce:transition-none',
      ].join(' ')}
    >
      {label}
    </div>
  )
}
