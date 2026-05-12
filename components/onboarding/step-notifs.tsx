'use client'

import { useEffect, useState } from 'react'

import { detectPlatform } from '@/lib/push/platform-detection'
import { trackEvent } from '@/lib/analytics/plausible'
import { IosInstallMini } from './ios-install-mini'
import type { NotifPermissionState } from './onboarding-flow-reducer'

interface StepNotifsProps {
  permission: NotifPermissionState
  onSetPermission: (state: NotifPermissionState) => void
  onNext: () => void
  onPrev: () => void
}

export function OnboardingStepNotifs({
  permission,
  onSetPermission,
  onNext,
  onPrev,
}: StepNotifsProps) {
  const [platform, setPlatform] = useState<ReturnType<typeof detectPlatform>>(null)

  useEffect(() => {
    const p = detectPlatform()
    setPlatform(p)

    if (typeof window !== 'undefined' && 'Notification' in window) {
      const perm = Notification.permission
      if (perm === 'granted') {
        onSetPermission('granted')
      } else if (perm === 'denied') {
        onSetPermission('denied')
      }
    }
  }, [onSetPermission])

  const isIosUninstalled = platform?.isIos && !platform.isStandalone && !platform.isInAppBrowser

  async function handleEnable() {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      onSetPermission('unsupported')
      return
    }
    const result = await Notification.requestPermission()
    if (result === 'granted') {
      onSetPermission('granted')
      trackEvent('Onboarding Notifications Enabled')
      // Subscribe push + set default prefs
      try {
        const vapidRes = await fetch('/api/push/vapid-public-key')
        if (!vapidRes.ok) {
          return
        }
        const { publicKey } = (await vapidRes.json()) as { publicKey: string }
        if (!publicKey) {
          return
        }
        const reg = await navigator.serviceWorker.ready
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
        })
        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subscription: sub.toJSON() }),
        })
        await fetch('/api/preferences/notifications', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            byType: {
              annonces: { push: true, email: false, inApp: true },
              homelies: { push: true, email: false, inApp: true },
              evenements: { push: true, email: false, inApp: true },
              missions: { push: true, email: false, inApp: true },
              intentions: { push: true, email: false, inApp: true },
              commentaires: { push: false, email: false, inApp: true },
              messages: { push: true, email: false, inApp: true },
              vieParoisse: { push: true, email: false, inApp: true },
            },
          }),
        })
      } catch {
        // Non bloquant : on continue même si la subscription échoue
      }
    } else if (result === 'denied') {
      onSetPermission('denied')
    }
  }

  const showGranted = permission === 'granted'
  const showDenied = permission === 'denied'
  const showUnsupported = permission === 'unsupported'

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-semibold text-[var(--color-text-primary)]">
          Reste connecté
        </h2>
        <p className="mt-1 text-sm text-[var(--color-text-primary)]/60">
          Reçois les annonces importantes de ta paroisse. Tu choisis quoi recevoir.
        </p>
      </div>

      {isIosUninstalled ? (
        <>
          <IosInstallMini />
          <button
            type="button"
            onClick={() => {
              onSetPermission('skipped')
              onNext()
            }}
            className="h-12 w-full rounded-xl border border-[var(--color-border)]/40 bg-transparent text-sm font-medium text-[var(--color-text-primary)] transition hover:bg-[var(--color-border)]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          >
            Je le ferai plus tard
          </button>
        </>
      ) : showGranted ? (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900 dark:bg-green-950 dark:text-green-200">
          Notifications déjà activées ✓
        </div>
      ) : showDenied ? (
        <div className="space-y-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
            Tu pourras activer les notifications dans{' '}
            <a
              href="/parametres/notifications"
              className="underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              Paramètres &gt; Notifications
            </a>
            .
          </div>
        </div>
      ) : showUnsupported ? (
        <div className="rounded-xl border border-[var(--color-border)]/40 bg-[var(--color-border)]/5 p-4 text-sm text-[var(--color-text-primary)]/70">
          Les notifications ne sont pas supportées sur ce navigateur.
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            void handleEnable()
          }}
          className="h-12 w-full rounded-xl bg-[var(--color-primary)] text-sm font-semibold text-[var(--color-background)] transition hover:bg-[var(--color-primary)]/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        >
          Activer les notifications
        </button>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onPrev}
          className="h-12 flex-1 rounded-xl border border-[var(--color-border)]/40 bg-transparent text-sm font-medium text-[var(--color-text-primary)] transition hover:bg-[var(--color-border)]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        >
          Précédent
        </button>
        <button
          type="button"
          onClick={onNext}
          className="h-12 flex-1 rounded-xl bg-[var(--color-primary)] text-sm font-semibold text-[var(--color-background)] transition hover:bg-[var(--color-primary)]/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        >
          Suivant
        </button>
      </div>
    </div>
  )
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}
