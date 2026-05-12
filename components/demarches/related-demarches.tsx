import Link from 'next/link'

import type { Demarche } from '../../lib/demarches/schema'

import { DemarcheIcon } from './demarche-icon'

interface RelatedDemarchesProps {
  demarches: Demarche[]
  currentParoisseSlug?: string | null
}

export function RelatedDemarches({ demarches, currentParoisseSlug }: RelatedDemarchesProps) {
  if (demarches.length === 0) return null

  return (
    <aside aria-labelledby="related-heading">
      <h2
        id="related-heading"
        className="font-display text-xl font-semibold text-[var(--color-text-primary)] md:text-2xl"
      >
        Démarches connexes
      </h2>
      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
        {demarches.map((d) => {
          const href = currentParoisseSlug
            ? `/demarches/${d.slug}?paroisse=${encodeURIComponent(currentParoisseSlug)}`
            : `/demarches/${d.slug}`
          return (
            <li key={d.slug}>
              <Link
                href={href}
                className="group flex items-center gap-3 rounded-lg border border-[var(--color-border)]/30 bg-[var(--color-background)] p-3 transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                  <DemarcheIcon name={d.icone} className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)]">
                    {d.titre}
                  </p>
                  <p className="text-xs text-[var(--color-text-primary)]/70">{d.sousTitre}</p>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
