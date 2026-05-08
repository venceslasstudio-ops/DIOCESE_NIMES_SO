'use client'

import { useEffect, useState } from 'react'

type EffectiveConnectionType = '4g' | '3g' | '2g' | 'slow-2g'

interface OnlineStatus {
  online: boolean
  effectiveType: EffectiveConnectionType | null
}

function getEffectiveType(): EffectiveConnectionType | null {
  if (typeof navigator === 'undefined') return null
  const conn = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection
  const type = conn?.effectiveType
  return type ? (type as EffectiveConnectionType) : null
}

export function useOnlineStatus(): OnlineStatus {
  const [status, setStatus] = useState<OnlineStatus>({
    online: true,
    effectiveType: null,
  })

  useEffect(() => {
    setStatus({
      online: navigator.onLine,
      effectiveType: getEffectiveType(),
    })

    function handleOnline() {
      setStatus({ online: true, effectiveType: getEffectiveType() })
    }
    function handleOffline() {
      setStatus({ online: false, effectiveType: null })
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  return status
}
