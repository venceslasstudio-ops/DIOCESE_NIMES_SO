'use client'

import { trackEvent } from '../../lib/analytics/plausible'
import { DemarcheCard } from './demarche-card'
import type { DemarcheCardProps } from './demarche-card'

export function TrackedDemarcheCard(props: DemarcheCardProps) {
  // Le wrapper capture le clic pour l'analytics ; la <DemarcheCard> contient
  // déjà le <Link> interactif et garde sa sémantique clavier native.
  return (
    <div
      onClickCapture={() => {
        trackEvent('Demarche Card Clicked', { demarche: props.demarche.slug })
      }}
    >
      <DemarcheCard {...props} />
    </div>
  )
}
