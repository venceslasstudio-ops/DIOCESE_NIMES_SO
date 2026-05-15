'use client'

import { type ReactNode, useEffect, useState } from 'react'

export const VIE_PAROISSE_STORAGE_KEY = 'hide_vie_paroisse'

interface VieParoisseVisibilityProps {
  children: ReactNode
}

function readHidden(): boolean {
  try {
    return localStorage.getItem(VIE_PAROISSE_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export function VieParoisseVisibility({ children }: VieParoisseVisibilityProps) {
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    setHidden(readHidden())

    function onStorage(e: StorageEvent) {
      if (e.key === VIE_PAROISSE_STORAGE_KEY) {
        setHidden(e.newValue === 'true')
      }
    }
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  if (hidden) return null
  return <>{children}</>
}
