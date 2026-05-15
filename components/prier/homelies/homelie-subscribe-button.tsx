'use client'

import * as React from 'react'

interface Props {
  pretreNom: string
}

export function HomelieSubscribeButton({ pretreNom: pretreNom }: Props) {
  const [subscribed, setSubscribed] = React.useState(false)
  const [loading, setLoading] = React.useState(false)

  const handleActivate = async () => {
    if (subscribed || loading) return
    setLoading(true)

    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        // Fallback: just mark as subscribed (no-op in unsupported browsers)
        setSubscribed(true)
        return
      }

      const permission = await Notification.requestPermission()
      if (permission !== 'granted') return

      const reg = await navigator.serviceWorker.ready
      const existing = await reg.pushManager.getSubscription()
      const subscription =
        existing ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '',
        }))

      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription }),
      })

      setSubscribed(true)
    } catch {
      // Silently fail — subscribe is best-effort
    } finally {
      setLoading(false)
    }
  }

  // Extract short name for display: "Père Olivier Dumas" → "P. Olivier"
  const shortName = pretreNom.replace(/^(Père|Père|Pere|R\.P\.|Fr\.)\s+/i, 'P. ')

  return (
    <div
      className="card"
      style={{
        marginTop: 20,
        padding: 14,
        background: 'var(--c-neutral-100)',
        border: 'none',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      {/* Bell icon */}
      <svg
        width={20}
        height={20}
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--c-secondary)"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6z" />
        <path d="M10 19a2 2 0 0 0 4 0" />
      </svg>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600 }}>
          {subscribed
            ? `Vous êtes abonné(e) aux homélies de ${shortName}`
            : `S'abonner aux homélies de ${shortName}`}
        </div>
        <div style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}>
          {subscribed ? 'Notification activée' : 'Notification dès publication'}
        </div>
      </div>

      {!subscribed ? (
        <button
          type="button"
          disabled={loading}
          onClick={() => {
            void handleActivate()
          }}
          aria-busy={loading}
          style={{
            padding: '8px 14px',
            borderRadius: 'var(--r-pill)',
            border: 'none',
            background: 'var(--c-secondary)',
            color: '#fff',
            fontSize: 13,
            fontWeight: 600,
            cursor: loading ? 'wait' : 'pointer',
            flexShrink: 0,
          }}
        >
          {loading ? '…' : 'Activer'}
        </button>
      ) : (
        <svg
          width={18}
          height={18}
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--c-secondary)"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-label="Abonné"
        >
          <path d="M5 12.5 9.5 17 19 7" />
        </svg>
      )}
    </div>
  )
}
