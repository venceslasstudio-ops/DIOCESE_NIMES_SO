'use client'

import { trackEvent } from '../../lib/analytics/plausible'

interface UrgentBannerProps {
  slug: string
  /** Numéro injecté depuis Settings.urgencyPhone (fallback hardcodé pour compat). */
  tel?: string
}

export function UrgentBanner({ slug, tel = '06 08 93 81 07' }: UrgentBannerProps) {
  const href = `tel:${tel.replace(/\s/g, '')}`

  return (
    <div
      role="alert"
      className="sticky top-0 z-40 -mx-4 mb-4 border-b border-red-200 bg-red-600 px-4 py-3 text-white md:static md:z-auto md:mx-0 md:mb-6 md:rounded-lg md:border"
    >
      <div className="mx-auto max-w-3xl">
        <p className="text-sm font-medium md:text-base">
          Pour une urgence obsèques, appelle directement, 24h/24 :
          <a
            href={href}
            className="ml-2 inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-sm font-semibold text-red-700 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-red-600"
            onClick={() => {
              trackEvent('Demarche Urgent Tel Click', { slug })
            }}
          >
            {tel}
          </a>
        </p>
      </div>
    </div>
  )
}
