'use client'

import { useEffect } from 'react'
import { trackEvent } from '@/lib/analytics/plausible'

interface Props {
  slug: string
}

export function EquipeProfileTracker({ slug }: Props) {
  useEffect(() => {
    trackEvent('Equipe Profile Viewed', { slug })
  }, [slug])

  return null
}
