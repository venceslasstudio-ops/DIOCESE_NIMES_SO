'use client'

import { useEffect, useState } from 'react'

export function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(false)

  useEffect(() => {
    // Check initial state
    setIsOffline(!navigator.onLine)

    const handleOnline = () => {
      setIsOffline(false)
    }
    const handleOffline = () => {
      setIsOffline(true)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  if (!isOffline) return null

  return (
    <div className="sticky top-0 z-40 border-b border-amber-200 bg-amber-100 px-4 py-2 text-center text-sm font-medium text-amber-900 shadow-sm transition-all dark:border-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
      Mode hors-ligne — derniers événements affichés
    </div>
  )
}
