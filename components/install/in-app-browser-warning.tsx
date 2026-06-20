'use client'

import { useEffect, useState } from 'react'

import { detectPlatform } from '@/lib/push/platform-detection'

const DISMISSED_KEY = 'iabWarningDismissed'

/**
 * Shown when the user opens the app from Facebook, Instagram, or TikTok's
 * in-app browser. Guides them to open in Safari instead.
 * Cannot show the install prompt from an IAB — install is impossible there.
 */
export function InAppBrowserWarning() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const platform = detectPlatform()
    if (!platform?.isInAppBrowser) return
    // Only show once per session
    const dismissed = sessionStorage.getItem(DISMISSED_KEY)
    if (!dismissed) setShow(true)
  }, [])

  function handleDismiss() {
    setShow(false)
    try {
      sessionStorage.setItem(DISMISSED_KEY, '1')
    } catch {
      /* noop */
    }
  }

  if (!show) return null

  return (
    <div
      role="region"
      aria-label="Avertissement navigateur intégré"
      className="fixed right-0 bottom-[calc(64px+env(safe-area-inset-bottom))] left-0 z-40 mx-auto max-w-lg px-3"
    >
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/95 p-3 shadow-lg backdrop-blur-md dark:border-amber-800 dark:bg-amber-950/90">
        <span aria-hidden="true" className="mt-0.5 shrink-0 text-xl">
          ⚠️
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
            Vous utilisez un navigateur intégré
          </p>
          <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-300">
            Pour une meilleure expérience et les notifications, ouvrez dans Safari. Touchez le menu{' '}
            <strong>…</strong> puis <strong>Ouvrir dans Safari</strong>.
          </p>
        </div>
        <button
          onClick={handleDismiss}
          aria-label="Fermer le message"
          className="mt-0.5 shrink-0 rounded-full p-1 text-amber-600 transition hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-amber-400 dark:hover:bg-amber-900"
        >
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}
