'use client'

import { trackEvent } from '../../lib/analytics/plausible'
import { DemarcheCard } from './demarche-card'
import type { DemarcheCardProps } from './demarche-card'

export function TrackedDemarcheCard(props: DemarcheCardProps) {
  // Analytics tracking via pointer capture on an inert wrapper.
  // The inner <DemarcheCard> contains the real <Link> for keyboard/screen-reader users.
  return (
    <div
      role="none"
      onPointerDownCapture={() => {
        trackEvent('Demarche Card Clicked', { demarche: props.demarche.slug })
      }}
    >
      <DemarcheCard {...props} />
    </div>
  )
}
