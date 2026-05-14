'use client'

import { useEffect } from 'react'
import { reportWebVitals } from '@/lib/observability/web-vitals'

/**
 * Composant client qui reporte les Web Vitals (LCP, INP, CLS, FCP, TTFB)
 * vers Plausible et Sentry avec échantillonnage (10 % prod, 100 % preview).
 * Utilise la lib officielle Google `web-vitals`.
 */
export function WebVitalsReporter() {
  useEffect(() => {
    reportWebVitals()
  }, [])

  return null
}
