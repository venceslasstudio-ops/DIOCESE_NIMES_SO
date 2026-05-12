'use client'

import { trackEvent } from '../../lib/analytics/plausible'
import { FaqAccordion } from '../ui/faq-accordion'
import type { FaqItem } from '../ui/faq-accordion'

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
        trackEvent('Demarche FAQ Opened', { question })
      }}
    />
  )
}
