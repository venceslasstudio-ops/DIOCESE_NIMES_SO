'use client'

import { useEffect, useState } from 'react'

const SW_UPDATE_EVENT = 'sw-update-available'

export function UpdateBanner() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    function handleUpdate() {
      setVisible(true)
    }
    window.addEventListener(SW_UPDATE_EVENT, handleUpdate)
    return () => {
      window.removeEventListener(SW_UPDATE_EVENT, handleUpdate)
    }
  }, [])

  if (!visible) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-4 px-4 pb-3 text-sm"
      style={{
        background: 'var(--color-surface-raised, #2A2F2B)',
        color: 'var(--color-neutral, #E1E5DF)',
        borderBottom: '1px solid var(--color-secondary, #4A634D)',
        paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)',
      }}
    >
      <span>Nouvelle version disponible</span>
      <button
        onClick={() => {
          window.location.reload()
        }}
        className="rounded-lg px-3 py-1 text-xs font-semibold transition-opacity hover:opacity-80"
        style={{
          background: 'var(--color-primary, #7A9E7E)',
          color: 'var(--color-background, #181C19)',
        }}
      >
        Rafraîchir
      </button>
    </div>
  )
}
