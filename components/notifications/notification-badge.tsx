'use client'

import { useNotificationCount } from './notification-count-provider'

/**
 * Badge compteur de notifications isolé.
 *
 * - Lit le compteur via useSyncExternalStore (aucun re-render de la navbar).
 * - Polling toutes les 60 s + Supabase realtime pour les mises à jour instantanées.
 * - a11y : aria-live="polite", role="status".
 */
export function NotificationBadge() {
  const { count, plus } = useNotificationCount()

  if (count <= 0) return null

  const label = plus ? '99+' : String(count)
  const ariaLabel = `${String(count)} notification${count > 1 ? 's' : ''} non lue${count > 1 ? 's' : ''}`

  return (
    <span
      role="status"
      aria-live="polite"
      aria-atomic="true"
      aria-label={ariaLabel}
      className="absolute -top-1 -right-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[10px] font-medium text-[var(--color-background)]"
    >
      {label}
    </span>
  )
}
