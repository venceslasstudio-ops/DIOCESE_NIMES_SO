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
      <p className="text-sm text-[var(--c-text-secondary)]">
        Connectez-vous pour recevoir les annonces de votre paroisse, vous inscrire aux événements,
        et recevoir la feuille paroissiale.
      </p>
      <div className="flex shrink-0 items-center gap-2">
        <Link
          href="/connexion"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--c-border)] bg-[var(--c-surface)] px-4 text-sm font-semibold transition-colors hover:bg-[var(--c-neutral-100)] focus-visible:ring-2 focus-visible:ring-[var(--c-primary)] focus-visible:outline-none"
        >
          Connexion
        </Link>
        <button
          onClick={handleDismiss}
          aria-label="Masquer l'encart de connexion"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--c-text-muted)] hover:text-[var(--c-text)] focus-visible:ring-2 focus-visible:ring-[var(--c-primary)] focus-visible:outline-none"
        >
          <svg
            width={16}
            height={16}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  )
}
