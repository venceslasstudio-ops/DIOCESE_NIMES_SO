'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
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
          Cette paroisse est en cours d&apos;enrichissement. Découvrez{' '}
          <strong>Notre-Dame des Enfants</strong>, paroisse pilote, en attendant.
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/paroisses/notre-dame-des-enfants"
            className="rounded-md bg-amber-100 px-3 py-1.5 text-sm font-medium text-amber-900 transition-colors hover:bg-amber-200"
          >
            Découvrir
          </Link>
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
