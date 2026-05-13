'use client'

import { FaqAccordion, type FaqItem } from '../ui/faq-accordion'
import { trackEvent } from '../../lib/analytics/plausible'

interface TrackedFaqAccordionProps {
  items: FaqItem[]
  headingId?: string
}

export function TrackedFaqAccordion({ items, headingId }: TrackedFaqAccordionProps) {
  return (
    <FaqAccordion
      items={items}
      headingId={headingId}
      onItemOpen={(question) => {
        trackEvent('Dons FAQ Opened', { question })
      }}
    />
  )
}
