'use client'

import { useEffect, useState } from 'react'

import { VIE_PAROISSE_STORAGE_KEY } from './vie-paroisse-visibility'

export function VieParoisseToggle() {
  const [hidden, setHidden] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    try {
      setHidden(localStorage.getItem(VIE_PAROISSE_STORAGE_KEY) === 'true')
    } catch {
      // localStorage unavailable
    }
  }, [])

  function toggle() {
    const next = !hidden
    setHidden(next)
    try {
      localStorage.setItem(VIE_PAROISSE_STORAGE_KEY, next ? 'true' : 'false')
    } catch {
      // localStorage unavailable
    }
    if (typeof window !== 'undefined' && 'plausible' in window) {
      const fn = (window as unknown as Record<string, unknown>).plausible
      if (typeof fn === 'function') {
        ;(fn as (event: string) => void)(
          next ? 'Vie Paroisse Section Hidden' : 'Vie Paroisse Section Shown',
        )
      }
    }
  }

  if (!mounted) return null

  return (
    <div className="flex items-center justify-between rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3">
      <div>
        <p className="text-sm font-medium text-[var(--color-text-primary)]">
          Section &quot;Vie de la Paroisse&quot;
        </p>
        <p className="mt-0.5 text-xs text-[var(--color-text-primary)]/60">
          Décès, mariages et baptêmes sur la page d&apos;accueil
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={!hidden}
        onClick={toggle}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
          hidden ? 'bg-[var(--color-text-primary)]/20' : 'bg-[var(--color-primary)]'
        }`}
        aria-label={
          hidden
            ? 'Afficher la section Vie de la Paroisse'
            : 'Masquer la section Vie de la Paroisse'
        }
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            hidden ? 'translate-x-1' : 'translate-x-6'
          }`}
        />
      </button>
    </div>
  )
}
