'use client'

import { useEffect, useState } from 'react'

interface WelcomeToastProps {
  userId: string
  paroisseName: string
}

const STORAGE_KEY = 'welcomeShown'

export function WelcomeToast({ userId, paroisseName }: WelcomeToastProps) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    try {
      const shown = localStorage.getItem(STORAGE_KEY)
      if (shown !== userId) {
        setVisible(true)
        localStorage.setItem(STORAGE_KEY, userId)
      }
    } catch {
      // localStorage unavailable (private mode)
    }
  }, [userId])

  if (!visible) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 max-w-sm rounded-lg border border-white/10 bg-[var(--color-surface)] px-4 py-3 shadow-lg"
    >
      <p className="text-sm text-[var(--color-text-primary)]">
        Bienvenue dans la communauté {paroisseName}.
      </p>
      <button
        onClick={() => {
          setVisible(false)
        }}
        className="text-muted-foreground absolute top-1 right-1 p-1 text-xs hover:text-[var(--color-text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:outline-none"
        aria-label="Fermer le message de bienvenue"
      >
        ✕
      </button>
    </div>
  )
}
