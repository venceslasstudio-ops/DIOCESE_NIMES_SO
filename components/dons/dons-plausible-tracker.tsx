'use client'

import { useEffect } from 'react'

import { trackEvent } from '../../lib/analytics/plausible'

export function DonsPlausibleTracker() {
  useEffect(() => {
    trackEvent('Dons Page Viewed')
  }, [])

  return null
}
