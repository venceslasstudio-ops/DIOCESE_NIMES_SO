'use client'

import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

interface Props {
  slug: string
}

export default function ParishEnrichmentBanner({ slug }: Props) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (slug === 'notre-dame-des-enfants') return
    const dismissed = localStorage.getItem(`parish-banner-dismissed-${slug}`)
    if (!dismissed) setVisible(true)
  }, [slug])

  const dismiss = () => {
    localStorage.setItem(`parish-banner-dismissed-${slug}`, '1')
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div
      role="banner"
      data-testid="enrichment-banner"
      className="relative border-b border-amber-200 bg-amber-50 px-4 py-3"
    >
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
        <p className="text-sm text-amber-900">
          Cette page sera bientôt complétée. Les horaires des messes ci-dessous sont à jour.
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={dismiss}
            aria-label="Masquer le bandeau"
            className="rounded-full p-1 text-amber-700 transition-colors hover:bg-amber-200"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
