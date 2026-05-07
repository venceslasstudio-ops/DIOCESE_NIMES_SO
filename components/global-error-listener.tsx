'use client'

import { useEffect } from 'react'

import { logClientError } from '@/lib/logger/client'

const ERROR_WINDOW_MS = 60_000
const MAX_ERRORS = 5

export function GlobalErrorListener() {
  useEffect(() => {
    // Throttle state local à cette instance du composant — jamais partagé entre sessions
    const errorTimestamps: number[] = []

    function isThrottled(): boolean {
      const now = Date.now()
      const windowStart = now - ERROR_WINDOW_MS
      while (errorTimestamps.length > 0 && (errorTimestamps[0] ?? 0) < windowStart) {
        errorTimestamps.shift()
      }
      if (errorTimestamps.length >= MAX_ERRORS) return true
      errorTimestamps.push(now)
      return false
    }

    function handleError(event: ErrorEvent) {
      if (isThrottled()) return
      const err =
        event.error instanceof Error ? event.error : new Error(event.message || 'Unknown error')
      logClientError(err, {
        boundary: 'window.onerror',
        extra: { filename: event.filename, lineno: event.lineno },
      })
    }

    function handleUnhandledRejection(event: PromiseRejectionEvent) {
      if (isThrottled()) return
      const reason: unknown = event.reason
      const err = reason instanceof Error ? reason : new Error(String(reason))
      logClientError(err, { boundary: 'unhandledrejection' })
    }

    window.addEventListener('error', handleError)
    window.addEventListener('unhandledrejection', handleUnhandledRejection)
    return () => {
      window.removeEventListener('error', handleError)
      window.removeEventListener('unhandledrejection', handleUnhandledRejection)
    }
  }, [])

  return null
}
