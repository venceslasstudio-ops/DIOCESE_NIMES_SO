'use client'

import { useEffect } from 'react'

/**
 * Masque la navbar globale sur cet écran "urgence focus" en ajoutant
 * la classe `route-urgent` sur <body>. Stylisée dans cloud-tokens.css.
 */
export function NavbarSuppressor() {
  useEffect(() => {
    document.body.classList.add('route-urgent')
    return () => {
      document.body.classList.remove('route-urgent')
    }
  }, [])

  return null
}
