'use client'

import { useEffect } from 'react'
import { trackEvent } from '@/lib/analytics/plausible'

export function PlausiblePetiteAnnonceView({
  slug,
  categorie,
}: {
  slug: string
  categorie: string
}) {
  useEffect(() => {
    trackEvent('Petite Annonce View', { slug, categorie })
  }, [slug, categorie])

  return null
}
