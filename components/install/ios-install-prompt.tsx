'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'

import { trackEvent } from '@/lib/analytics/plausible'
import { detectPlatform } from '@/lib/push/platform-detection'

const IosInstallTutorial = dynamic(() =>
  import('./ios-install-tutorial').then((m) => m.IosInstallTutorial),
)
const DigestOptInDialog = dynamic(() =>
  import('./digest-opt-in-dialog').then((m) => m.DigestOptInDialog),
)

const COOKIE_NAME = 'iosInstallPromptDismissedAt'
const VISIT_COUNT_KEY = 'iosInstallPromptVisitCount'
const DISMISS_COOLDOWN_DAYS = 14
const FORCE_SHOW_VISIT_THRESHOLD = 5

function getCookieDismissedAt(): Date | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.split('; ').find((c) => c.startsWith(`${COOKIE_NAME}=`))
  if (!match) return null
  const val = match.split('=')[1]
  const d = new Date(decodeURIComponent(val ?? ''))
  return isNaN(d.getTime()) ? null : d
}

function isDismissCooldownActive(): boolean {
  const dismissedAt = getCookieDismissedAt()
  if (!dismissedAt) return false
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - DISMISS_COOLDOWN_DAYS)
  return dismissedAt > cutoff
}

function incrementAndGetVisitCount(): number {
  try {
    const raw = sessionStorage.getItem(VISIT_COUNT_KEY)
    const count = raw ? parseInt(raw, 10) + 1 : 1
    sessionStorage.setItem(VISIT_COUNT_KEY, String(count))
    return count
  } catch {
    return 1
  }
}

/**
 * Sticky bottom banner shown to iOS Safari users who haven't installed the PWA.
 * Respects a 14-day dismiss cooldown but re-shows after 5+ visits in that window.
 * Must not be in the Liquid Glass navbar tree — rendered fixed, isolated stacking context.
 */
export function IosInstallPrompt({ userId }: { userId?: string }) {
  const [show, setShow] = useState(false)
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [digestOpen, setDigestOpen] = useState(false)

  useEffect(() => {
    const platform = detectPlatform()
    if (!platform) return
    if (!platform.isIos || platform.isStandalone || platform.isInAppBrowser) return

    const visitCount = incrementAndGetVisitCount()
    const dismissed = isDismissCooldownActive()

    // Show if not dismissed, OR if >= 5 visits despite dismiss cookie
    if (!dismissed || visitCount >= FORCE_SHOW_VISIT_THRESHOLD) {
      setShow(true)
      trackEvent('iOS Install Prompt Shown')
    }
  }, [])

  async function handleDismiss() {
    setShow(false)
    trackEvent('iOS Install Prompt Dismissed')
    try {
      await fetch('/api/install-prompt/dismiss', { method: 'POST' })
    } catch {
      // Non-fatal: cookie will be set server-side on next request
    }
  }

  function handleTutorialOpen() {
    setTutorialOpen(true)
    trackEvent('iOS Install Prompt Tutorial Opened')
  }

  function handleDigestOpen() {
    setDigestOpen(true)
    trackEvent('Digest Opt-in From iOS Prompt')
  }

  if (!show) return null

  return (
    <>
      <div
        role="region"
        aria-label="Installer l'application"
        className="fixed right-0 bottom-[calc(64px+env(safe-area-inset-bottom))] left-0 z-40 mx-auto max-w-lg px-3"
      >
        <div className="flex items-center gap-3 rounded-2xl border border-white/20 bg-white/90 p-3 shadow-lg backdrop-blur-md dark:bg-zinc-900/90">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/apple-icon-180.png"
            alt="App icon"
            className="h-11 w-11 shrink-0 rounded-xl"
            aria-hidden="true"
          />

          <div className="min-w-0 flex-1">
            <p className="text-sm leading-tight font-medium text-zinc-900 dark:text-zinc-100">
              Installe l&apos;app sur ton écran d&apos;accueil
            </p>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Pour recevoir les notifications push iOS
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-1.5">
            <button
              onClick={handleTutorialOpen}
              className="bg-primary hover:bg-primary/90 focus-visible:outline-primary rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Voir comment
            </button>
            <button
              onClick={handleDigestOpen}
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Digest email
            </button>
          </div>

          <button
            onClick={() => {
              void handleDismiss()
            }}
            aria-label="Fermer le bandeau d'installation"
            className="ml-1 shrink-0 rounded-full p-1 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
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

      {tutorialOpen ? (
        <IosInstallTutorial
          open={tutorialOpen}
          onClose={() => {
            setTutorialOpen(false)
          }}
        />
      ) : null}
      {digestOpen ? (
        <DigestOptInDialog
          open={digestOpen}
          onClose={() => {
            setDigestOpen(false)
          }}
          userId={userId}
        />
      ) : null}
    </>
  )
}
