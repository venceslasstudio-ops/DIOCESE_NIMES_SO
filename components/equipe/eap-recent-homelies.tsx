import Link from 'next/link'

import type { HomelieTeaser } from '@/lib/equipe/get-homelies-by-author'

interface EapRecentHomeliesProps {
  homelies: HomelieTeaser[]
}

export function EapRecentHomelies({ homelies }: EapRecentHomeliesProps) {
  if (homelies.length === 0) return null

  return (
    <section aria-labelledby="homelies-heading" className="space-y-4">
      <h2 id="homelies-heading" className="text-lg font-semibold text-[var(--color-text-primary)]">
        Dernières homélies
      </h2>
      <div className="grid gap-3">
        {homelies.map((h) => (
          <Link
            key={h.id}
            href={`/prier/homelies/${h.slug ?? ''}`}
            className="group block rounded-lg border border-[var(--color-border)]/40 bg-[var(--color-surface)] p-4 hover:bg-[var(--color-border)]/10 focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <p className="font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)]">
              {h.titre}
            </p>
            <p className="text-xs text-[var(--color-text-primary)]/50">
              {h.paroisse && typeof h.paroisse === 'object' ? h.paroisse.nom : ''}
              {h.date ? ` — ${new Date(h.date).toLocaleDateString('fr-FR')}` : ''}
            </p>
          </Link>
        ))}
      </div>
    </section>
  )
}
