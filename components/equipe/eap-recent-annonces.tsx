import Link from 'next/link'

import type { AnnonceTeaser } from '@/lib/equipe/get-annonces-by-author'

interface EapRecentAnnoncesProps {
  annonces: AnnonceTeaser[]
}

export function EapRecentAnnonces({ annonces }: EapRecentAnnoncesProps) {
  if (annonces.length === 0) return null

  return (
    <section aria-labelledby="annonces-heading" className="space-y-4">
      <h2 id="annonces-heading" className="text-lg font-semibold text-[var(--color-text-primary)]">
        Dernières annonces
      </h2>
      <div className="grid gap-3">
        {annonces.map((a) => (
          <Link
            key={a.id}
            href={`/annonces/${a.slug ?? ''}`}
            className="group block rounded-lg border border-[var(--color-border)]/40 bg-[var(--color-surface)] p-4 hover:bg-[var(--color-border)]/10 focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <p className="font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)]">
              {a.titre}
            </p>
            <p className="text-xs text-[var(--color-text-primary)]/50">
              {a.paroisse && typeof a.paroisse === 'object' ? a.paroisse.nom : ''}
              {a.publishedAt ? ` — ${new Date(a.publishedAt).toLocaleDateString('fr-FR')}` : ''}
            </p>
          </Link>
        ))}
      </div>
    </section>
  )
}
