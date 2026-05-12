'use client'

import { useEffect } from 'react'

import { trackEvent } from '../../lib/analytics/plausible'

export function HubPlausibleTracker({ paroisseSlug }: { paroisseSlug?: string | null }) {
  useEffect(() => {
    trackEvent('Demarches Hub Viewed', paroisseSlug ? { paroisse: paroisseSlug } : undefined)
  }, [paroisseSlug])
  return null
}
