'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

import { IconBell, ArrRight, Logo } from '@/components/design-system/primitives'
import { detectPlatform } from '@/lib/push/platform-detection'
import { trackEvent } from '@/lib/analytics/plausible'
import type { NotifPermissionState } from './onboarding-flow-reducer'

interface StepNotifsProps {
  permission: NotifPermissionState
  onSetPermission: (state: NotifPermissionState) => void
  onNext: () => void
  onPrev: () => void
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

export function OnboardingStepNotifs({ permission, onSetPermission, onNext }: StepNotifsProps) {
  const [platform, setPlatform] = useState<ReturnType<typeof detectPlatform>>(null)
  const [digestEnabled, setDigestEnabled] = useState(true)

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
      try {
        const vapidRes = await fetch('/api/push/vapid-public-key')
        if (!vapidRes.ok) return
        const { publicKey } = (await vapidRes.json()) as { publicKey?: string }
        if (!publicKey) return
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

  function handleSkipNotifs() {
    onSetPermission('skipped')
    onNext()
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100%',
        padding: '20px 0 0',
      }}
    >
      {/* Bell icon */}
      <div
        style={{
          width: 84,
          height: 84,
          borderRadius: 'var(--r-5)',
          background: 'var(--c-neutral-100)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: 'center',
          marginTop: 12,
          marginBottom: 24,
          color: 'var(--c-secondary)',
        }}
        aria-hidden="true"
      >
        <IconBell size={36} />
      </div>

      {/* Heading */}
      <h2
        id="onboarding-step-3-heading"
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 24,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacing: '-0.02em',
          color: 'var(--c-text)',
          margin: 0,
        }}
      >
        Ne rien manquer
        <br />
        de votre paroisse.
      </h2>
      <p style={{ color: 'var(--c-text-muted)', fontSize: 14, marginTop: 10, lineHeight: 1.5 }}>
        Recevez une notification quand une annonce, homélie ou événement important est publié.
      </p>

      {/* Push permission card */}
      <div
        style={{
          marginTop: 24,
          padding: 16,
          borderRadius: 'var(--r-3)',
          background: 'var(--c-surface)',
          border: '1px solid var(--c-border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Logo size={32} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12.5, color: 'var(--c-text-muted)' }}>Nîmes Sud-Ouest</div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--c-text)' }}>
              Souhaite vous envoyer des notifications
            </div>
          </div>
        </div>

        {permission === 'granted' ? (
          <p
            style={{
              fontSize: 12,
              color: 'var(--c-secondary)',
              marginTop: 8,
              fontWeight: 500,
            }}
          >
            Notifications déjà activées ✓
          </p>
        ) : permission === 'denied' ? (
          <p style={{ fontSize: 12, color: 'var(--c-text-muted)', marginTop: 8 }}>
            Bloquées par le navigateur. Activez-les dans{' '}
            <Link
              href="/parametres/notifications"
              style={{ color: 'var(--c-secondary)', textDecoration: 'underline' }}
            >
              Paramètres
            </Link>
            .
          </p>
        ) : permission === 'unsupported' ? (
          <p style={{ fontSize: 12, color: 'var(--c-text-muted)', marginTop: 8 }}>
            Non supportées sur ce navigateur.
          </p>
        ) : isIosUninstalled ? (
          <p style={{ fontSize: 12, color: 'var(--c-text-muted)', marginTop: 8 }}>
            Ajoutez l&apos;app à l&apos;écran d&apos;accueil pour activer les notifications.
          </p>
        ) : (
          <p style={{ fontSize: 12, color: 'var(--c-text-muted)', marginTop: 8 }}>
            Vous pourrez personnaliser par type et paroisse plus tard.
          </p>
        )}

        {/* Action buttons inside the card — only show when pending/ios */}
        {permission === 'pending' && !isIosUninstalled ? (
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button
              type="button"
              onClick={handleSkipNotifs}
              style={{
                flex: 1,
                padding: '10px 12px',
                fontSize: 13,
                borderRadius: 'var(--r-3)',
                border: '1px solid var(--c-border)',
                background: 'var(--c-surface)',
                color: 'var(--c-text)',
                cursor: 'pointer',
                fontWeight: 500,
              }}
            >
              Pas maintenant
            </button>
            <button
              type="button"
              onClick={() => {
                void handleEnable()
              }}
              style={{
                flex: 1.4,
                padding: '10px 12px',
                fontSize: 13,
                fontWeight: 600,
                borderRadius: 'var(--r-3)',
                border: 'none',
                background: 'var(--c-secondary)',
                color: '#fff',
                cursor: 'pointer',
              }}
            >
              Activer
            </button>
          </div>
        ) : null}

        {isIosUninstalled ? (
          <button
            type="button"
            onClick={handleSkipNotifs}
            style={{
              marginTop: 12,
              width: '100%',
              padding: '10px 12px',
              fontSize: 13,
              borderRadius: 'var(--r-3)',
              border: '1px solid var(--c-border)',
              background: 'var(--c-surface)',
              color: 'var(--c-text)',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            Je le ferai plus tard
          </button>
        ) : null}
      </div>

      {/* Digest hebdo card */}
      <div
        style={{
          marginTop: 18,
          padding: '14px',
          borderRadius: 'var(--r-3)',
          background: 'var(--c-neutral-100)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--c-text)' }}>
              Digest hebdo par email
            </div>
            <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>
              Chaque mercredi à 21 h.
            </div>
          </div>
          {/* Toggle switch */}
          <button
            type="button"
            role="switch"
            aria-checked={digestEnabled}
            aria-label="Activer le digest hebdomadaire par email"
            onClick={() => {
              setDigestEnabled((v) => !v)
            }}
            style={{
              width: 38,
              height: 22,
              borderRadius: 'var(--r-pill)',
              background: digestEnabled ? 'var(--c-secondary)' : 'var(--c-neutral-300)',
              position: 'relative',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
              transition: 'background .2s',
              flexShrink: 0,
            }}
          >
            <span
              style={{
                position: 'absolute',
                top: 2,
                left: digestEnabled ? 'calc(100% - 20px)' : 2,
                width: 18,
                height: 18,
                borderRadius: '50%',
                background: '#fff',
                transition: 'left .2s',
                display: 'block',
              }}
            />
          </button>
        </div>
      </div>

      <div style={{ flex: 1 }} />

      {/* Continue CTA */}
      <button
        type="button"
        onClick={onNext}
        style={{
          marginTop: 24,
          width: '100%',
          height: 48,
          borderRadius: 'var(--r-3)',
          background: 'var(--c-secondary)',
          color: '#fff',
          border: 'none',
          fontSize: 15,
          fontWeight: 600,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
        aria-label="Continuer vers l'étape suivante"
      >
        Continuer
        <ArrRight size={18} />
      </button>
    </div>
  )
}
