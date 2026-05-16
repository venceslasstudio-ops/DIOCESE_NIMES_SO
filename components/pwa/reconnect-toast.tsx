'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

export function ReconnectToast() {
  const router = useRouter()
  const wasOfflineRef = useRef(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    wasOfflineRef.current = !navigator.onLine

    const onOnline = () => {
      // Ne déclencher que si on était offline (évite les flaps réseau au boot)
      if (!wasOfflineRef.current) return
      wasOfflineRef.current = false
      toast('Connexion rétablie', {
        description: 'Le contenu peut être périmé.',
        duration: 8000,
        action: {
          label: 'Actualiser',
          onClick: () => {
            router.refresh()
          },
        },
      })
    }
    const onOffline = () => {
      wasOfflineRef.current = true
    }

    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [router])

  return null
}
