import Link from 'next/link'

import { getRecentVieParoisse } from '../../lib/vie-paroisse/get-vie-paroisse'
import { getNomAffiche } from '../../lib/vie-paroisse/nom-affiche'
import type { VieParoisseItem } from '../../lib/vie-paroisse/get-vie-paroisse'
import { VieParoisseCard } from './vie-paroisse-card'

function computeDisplayName(item: VieParoisseItem): string {
  const consenti = item.consentementPublication ?? false
  const nom = getNomAffiche(item.nomPrincipal, consenti)
  if (item.type === 'mariage') {
    const nom2 = item.nomSecondaire ? getNomAffiche(item.nomSecondaire, consenti) : null
    return nom2 ? `${nom} & ${nom2}` : nom
  }
  return nom
}

interface VieParoisseSectionProps {
  paroisse?: string | null
}

export async function VieParoisseSection({ paroisse }: VieParoisseSectionProps) {
  const items = await getRecentVieParoisse(paroisse, 6).catch(() => [])

  return (
    <section aria-labelledby="vie-paroisse-heading" className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h2
          id="vie-paroisse-heading"
          className="font-display text-xl font-semibold text-[var(--color-text-primary)]"
        >
          <span aria-hidden="true">✝️</span> Vie de la Paroisse
        </h2>
        <Link
          href="/vie-paroisse"
          className="min-h-[44px] min-w-[44px] text-sm font-medium text-[var(--color-primary)] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        >
          Voir tout
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-[var(--color-text-primary)]/60">
          Aucun événement récent pour cette paroisse.
        </p>
      ) : (
        <>
          <div
            role="list"
            aria-label="Événements récents de la paroisse"
            style={{ padding: '0 16px' }}
          >
            {items.map((item) => (
              <VieParoisseCard
                key={item.id}
                item={item}
                displayName={computeDisplayName(item)}
                showParoisse={!paroisse}
              />
            ))}
          </div>

          <p className="mt-3 text-xs text-[var(--color-text-primary)]/40">
            Ces informations sont publiées avec le consentement des familles.{' '}
            <Link
              href="/politique-de-confidentialite"
              className="underline underline-offset-2 hover:text-[var(--color-text-primary)]/60"
            >
              Politique de confidentialité
            </Link>
          </p>
        </>
      )}
    </section>
  )
}
