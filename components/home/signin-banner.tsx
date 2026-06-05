'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { trackEvent } from '../../lib/analytics/plausible'

const DISMISS_COOKIE = 'home_signin_dismissed_at'
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

function readDismissed(): boolean {
  try {
    const raw = document.cookie.split('; ').find((row) => row.startsWith(`${DISMISS_COOKIE}=`))
    if (!raw) return false
    const ts = Number(raw.split('=')[1])
    return !Number.isNaN(ts) && Date.now() - ts < SEVEN_DAYS_MS
  } catch {
    return false
  }
}

function setDismissed() {
  try {
    document.cookie = `${DISMISS_COOKIE}=${String(Date.now())}; path=/; max-age=${String(SEVEN_DAYS_MS / 1000)}`
  } catch {
    /* no-op */
  }
}

export function SigninBanner() {
  const [dismissed, setDismissedState] = useState(true)

  useEffect(() => {
    setDismissedState(readDismissed())
  }, [])

  if (dismissed) return null

  const handleDismiss = () => {
    setDismissedState(true)
    setDismissed()
    trackEvent('Home Signin Banner Dismissed')
  }

  return (
    <div
      className="mx-auto mt-4 flex max-w-6xl items-center justify-between gap-4 rounded-xl border px-4 py-3"
      style={{
        background: 'var(--c-primary-soft)',
        borderColor: 'color-mix(in srgb, var(--c-primary) 18%, transparent)',
      }}
    >
      <p className="text-sm text-[var(--color-text-primary)]/80">
        Connecte-toi pour recevoir les annonces de ta paroisse, t&apos;inscrire aux événements, et
        recevoir la feuille paroissiale.
      </p>
      <div className="flex shrink-0 items-center gap-2">
        <Link
          href="/connexion"
          className="focus-visible:ring-ring inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border)] bg-transparent px-4 text-sm font-medium shadow-sm transition-colors hover:bg-[var(--color-muted)] focus-visible:ring-1 focus-visible:outline-none"
        >
          Connexion
        </Link>
        <button
          onClick={handleDismiss}
          aria-label="Masquer l'encart de connexion"
          className="p-1 text-[var(--color-text-primary)]/60 hover:text-[var(--color-text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:outline-none"
        >
          ✕
        </button>
      </div>
    </div>
  )
}
