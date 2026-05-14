'use client'

import { useRouteFocus } from '@/lib/a11y/use-route-focus'

export function RouteAnnouncer() {
  useRouteFocus()

  return <div id="route-announcer" aria-live="polite" aria-atomic="true" className="sr-only" />
}
