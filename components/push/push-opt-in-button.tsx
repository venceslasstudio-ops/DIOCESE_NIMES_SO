'use client'

import { usePushSubscription } from '@/lib/push/use-push-subscription'
import { Button } from '@/components/ui/button'
import { Loader2, Bell, BellOff } from 'lucide-react'

/**
 * Bouton d'activation / désactivation des notifications push.
 *
 * Utilisé dans /parametres (story 6.3) et bandeau optionnel du centre de
 * notifications (story 5.3).
 *
 * États :
 * - idle → bouton activer
 * - granted + subscribed → bouton désactiver + statut
 * - denied → message d'aide
 * - unsupported (iOS non-installé) → null (story 5.6 prend le relais)
 * - subscribing / unsubscribing → spinner accessible
 */
export function PushOptInButton() {
  const { status, isSupported, subscribe, unsubscribe } = usePushSubscription()

  // iOS non-PWA ou navigateur incompatible → rendu null (bandeau dédié story 5.6)
  if (!isSupported) {
    return null
  }

  const isSubscribing = status === 'subscribing'
  const isUnsubscribing = status === 'unsubscribing'
  const isSubscribed = status === 'subscribed'
  const isDenied = status === 'denied'

  if (isDenied) {
    return (
      <div className="text-sm text-muted-foreground" role="status" aria-live="polite">
        Notifications bloquées dans le navigateur — pour les réactiver, ouvre les réglages du site.
      </div>
    )
  }

  if (isSubscribed) {
    return (
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => void unsubscribe()}
          disabled={isUnsubscribing}
          aria-pressed={true}
          aria-busy={isUnsubscribing}
          className="inline-flex items-center gap-2"
        >
          {isUnsubscribing ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <BellOff className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{isUnsubscribing ? 'Désactivation…' : 'Désactiver les notifications'}</span>
        </Button>
        <span className="text-sm text-muted-foreground" role="status" aria-live="polite">
          Notifications activées
        </span>
      </div>
    )
  }

  // idle, granted (mais pas encore subscribed), error → bouton activer
  return (
    <Button
      variant="default"
      size="sm"
      onClick={() => void subscribe()}
      disabled={isSubscribing}
      aria-pressed={false}
      aria-busy={isSubscribing}
      className="inline-flex items-center gap-2"
    >
      {isSubscribing ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <Bell className="h-4 w-4" aria-hidden="true" />
      )}
      <span>{isSubscribing ? 'Activation…' : 'Activer les notifications'}</span>
    </Button>
  )
}
