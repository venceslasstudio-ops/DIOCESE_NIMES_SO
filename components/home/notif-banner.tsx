'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { trackEvent } from '../../lib/analytics/plausible'

const DISMISS_COOKIE = 'home_notif_banner_dismissed_at'
const SIX_HOURS_MS = 6 * 60 * 60 * 1000

function readDismissed(): boolean {
  try {
    const raw = document.cookie.split('; ').find((row) => row.startsWith(`${DISMISS_COOKIE}=`))
    if (!raw) return false
    const ts = Number(raw.split('=')[1])
    return !Number.isNaN(ts) && Date.now() - ts < SIX_HOURS_MS
  } catch {
    return false
  }
}

function setDismissed() {
  try {
    document.cookie = `${DISMISS_COOKIE}=${String(Date.now())}; path=/; max-age=${String(SIX_HOURS_MS / 1000)}`
  } catch {
    /* no-op */
  }
}

interface NotifBannerProps {
  initialCount: number
}

export function NotifBanner({ initialCount }: NotifBannerProps) {
  const [dismissed, setDismissedState] = useState(true)
  const [count, setCount] = useState(initialCount)

  useEffect(() => {
    setDismissedState(readDismissed())

    // Poll for updates every 30s
    const poll = async () => {
      try {
        const res = await fetch('/api/notifications/unread-count', { cache: 'no-store' })
        if (res.ok) {
          const data = (await res.json()) as { unreadCount: number }
          setCount(data.unreadCount)
        }
      } catch {
        // ignore polling errors
      }
    }
    const interval = setInterval(() => {
      void poll()
    }, 30000)

    return () => {
      clearInterval(interval)
    }
  }, [])

  if (dismissed || count <= 0) return null

  const handleDismiss = () => {
    setDismissedState(true)
    setDismissed()
    trackEvent('Home Notif Banner Dismissed')
  }

  return (
    <div className="bg-primary/10 border-primary/20 sticky top-0 z-40 flex h-9 items-center justify-center gap-2 border-b px-4 text-xs font-medium text-[var(--color-text-primary)]">
      <span aria-live="polite">
        Vous avez {count} nouvelle{count > 1 ? 's' : ''} notification{count > 1 ? 's' : ''}
      </span>
      <Link
        href="/notifications"
        className="text-primary hover:text-primary/80 underline underline-offset-2"
      >
        Voir
      </Link>
      <button
        onClick={handleDismiss}
        aria-label="Masquer le bandeau de notifications"
        className="ml-1 text-[var(--color-text-primary)]/60 hover:text-[var(--color-text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:outline-none"
      >
        ✕
      </button>
    </div>
  )
}
