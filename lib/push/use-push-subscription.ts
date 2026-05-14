'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { trackEvent } from '@/lib/analytics/plausible'

import { urlBase64ToUint8Array } from './utils'

export type PushStatus =
  | 'idle'
  | 'unsupported'
  | 'denied'
  | 'granted'
  | 'subscribing'
  | 'subscribed'
  | 'unsubscribing'
  | 'error'

export interface UsePushSubscriptionReturn {
  status: PushStatus
  isSupported: boolean
  permission: NotificationPermission
  subscription: PushSubscription | null
  subscribe: () => Promise<{ ok: true } | { ok: false; reason: string }>
  unsubscribe: () => Promise<{ ok: true } | { ok: false; reason: string }>
  error: Error | null
}

/**
 * Détecte si la Web Push est supportée sur ce navigateur / device.
 * Sur iOS Safari non-installé en PWA → false (Web Push iOS exige PWA installée depuis iOS 16.4).
 */
function detectSupport(): boolean {
  const hasServiceWorker = 'serviceWorker' in navigator
  const hasPushManager = 'PushManager' in window
  const hasNotification = 'Notification' in window

  if (!hasServiceWorker || !hasPushManager || !hasNotification) {
    return false
  }

  const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent)
  const isInStandalone =
    ('standalone' in navigator &&
      (navigator as unknown as { standalone?: boolean }).standalone === true) ||
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches)

  if (isIos && !isInStandalone) {
    return false
  }

  return true
}

/**
 * Hook React pour gérer l'abonnement / désabonnement aux notifications push.
 * N'utilise PAS de Context global → 0 impact sur la navbar (cf. zero-freeze-navigation.md).
 */
export function usePushSubscription(): UsePushSubscriptionReturn {
  const [status, setStatus] = useState<PushStatus>('idle')
  const [permission, setPermission] = useState<NotificationPermission>('default')
  const [subscription, setSubscription] = useState<PushSubscription | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const isSupported = detectSupport()

  const isMountedRef = useRef(true)

  useEffect(() => {
    if (!isSupported) {
      setStatus('unsupported')
      return
    }

    // État initial basé sur la permission actuelle
    const currentPermission = Notification.permission
    setPermission(currentPermission)

    if (currentPermission === 'denied') {
      setStatus('denied')
      return
    }

    // Récupérer la subscription existante si déjà enregistrée
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => {
        if (!isMountedRef.current) return
        if (sub) {
          setSubscription(sub)
          setStatus('subscribed')
        } else if (currentPermission === 'granted') {
          setStatus('granted')
        } else {
          setStatus('idle')
        }
      })
      .catch((err: unknown) => {
        if (!isMountedRef.current) return
        setError(err instanceof Error ? err : new Error(String(err)))
        setStatus('error')
      })

    return () => {
      isMountedRef.current = false
    }
  }, [isSupported])

  const subscribe = useCallback(async (): Promise<{ ok: true } | { ok: false; reason: string }> => {
    if (!isSupported) {
      return { ok: false, reason: 'Web Push non supportée sur ce navigateur.' }
    }

    setStatus('subscribing')
    setError(null)

    try {
      // 1. Demander la permission
      const newPermission = await Notification.requestPermission()
      setPermission(newPermission)

      if (newPermission === 'denied') {
        setStatus('denied')
        trackEvent('Push Opt-In', { action: 'denied' })
        return { ok: false, reason: 'Permission de notification refusée.' }
      }

      // 2. Récupérer la clé VAPID publique
      const vapidRes = await fetch('/api/push/vapid-public-key')
      if (!vapidRes.ok) {
        setStatus('error')
        return { ok: false, reason: 'Service push temporairement indisponible.' }
      }
      const vapidJson: { publicKey: string } = await vapidRes.json()
      const { publicKey } = vapidJson

      // 3. Souscrire via le Service Worker
      const registration = await navigator.serviceWorker.ready
      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as BufferSource,
      })

      // 4. Persister côté serveur
      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      })

      if (!res.ok) {
        // Rollback côté client
        await sub.unsubscribe().catch(() => {
          // silence
        })
        setStatus('error')
        return { ok: false, reason: "Échec de l'enregistrement côté serveur." }
      }

      setSubscription(sub)
      setStatus('subscribed')
      trackEvent('Push Opt-In', { action: 'subscribe' })
      return { ok: true }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      setError(err instanceof Error ? err : new Error(message))
      setStatus('error')
      return { ok: false, reason: message }
    }
  }, [isSupported])

  const unsubscribe = useCallback(async (): Promise<
    { ok: true } | { ok: false; reason: string }
  > => {
    if (!isSupported) {
      return { ok: false, reason: 'Web Push non supportée sur ce navigateur.' }
    }

    setStatus('unsubscribing')
    setError(null)

    try {
      const registration = await navigator.serviceWorker.ready
      const sub = await registration.pushManager.getSubscription()

      if (sub) {
        await sub.unsubscribe()
      }

      const res = await fetch('/api/push/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })

      if (!res.ok) {
        setStatus('error')
        return { ok: false, reason: 'Échec de la désinscription côté serveur.' }
      }

      setSubscription(null)
      setStatus('idle')
      trackEvent('Push Opt-In', { action: 'unsubscribe' })
      return { ok: true }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      setError(err instanceof Error ? err : new Error(message))
      setStatus('error')
      return { ok: false, reason: message }
    }
  }, [isSupported])

  return {
    status,
    isSupported,
    permission,
    subscription,
    subscribe,
    unsubscribe,
    error,
  }
}
