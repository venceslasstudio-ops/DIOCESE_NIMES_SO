import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { z } from 'zod'

import { VieParoisseCard } from '../../../components/vie-paroisse/vie-paroisse-card'
import { VieParoisseTypeFilters } from '../../../components/vie-paroisse/vie-paroisse-type-filters'
import {
  getPaginatedVieParoisse,
  type VieParoisseItem,
} from '../../../lib/vie-paroisse/get-vie-paroisse'
import { getNomAffiche } from '../../../lib/vie-paroisse/nom-affiche'
import { buildPageMetadata } from '../../../lib/seo/build-page-metadata'
import { stringifyJsonLd } from '../../../lib/seo/stringify-json-ld'

const typeSchema = z.enum(['deces', 'mariage', 'bapteme']).optional()
const paroisseSchema = z
  .enum(['bethleem', 'notre-dame-des-enfants', 'caissargues', 'saint-pierre', 'saint-cesaire'])
  .optional()

interface PageProps {
  searchParams: Promise<{ type?: string; paroisse?: string; cursor?: string }>
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams
  const hasFilter = Boolean(params.type ?? params.paroisse)
  return {
    ...buildPageMetadata({
      title: 'Vie de la Paroisse — Nîmes Sud-Ouest',
      description: 'Décès, mariages et baptêmes de nos paroisses.',
      canonical: '/vie-paroisse',
      type: 'website',
      siteName: 'Paroisses Nîmes Sud-Ouest',
      locale: 'fr_FR',
    }),
    robots: hasFilter ? 'noindex, follow' : 'index, follow',
  }
}

export default async function VieParoissePage({ searchParams }: PageProps) {
  const params = await searchParams

  const type = typeSchema.safeParse(params.type).success ? params.type : undefined
  const paroisse = paroisseSchema.safeParse(params.paroisse).success ? params.paroisse : undefined
  const cursor = typeof params.cursor === 'string' ? params.cursor : undefined

  const { docs, nextCursor, hasMore } = await getPaginatedVieParoisse({
    paroisseSlug: paroisse ?? null,
    type: type ?? null,
    cursor: cursor ?? null,
    limit: 20,
  }).catch(() => ({ docs: [], nextCursor: null, hasMore: false }))

  const jsonLd = buildJsonLd(docs)

  const nextParams = new URLSearchParams()
  if (type) nextParams.set('type', type)
  if (paroisse) nextParams.set('paroisse', paroisse)
  if (nextCursor) nextParams.set('cursor', nextCursor)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: stringifyJsonLd(jsonLd) }}
      />

      <section className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="font-display mb-6 text-2xl font-semibold text-[var(--color-text-primary)]">
          <span aria-hidden="true">✝️</span> Vie de la Paroisse
        </h1>

        <div className="mb-6">
          <Suspense>
            <VieParoisseTypeFilters currentType={type ?? null} />
          </Suspense>
        </div>

        {docs.length === 0 ? (
          <p className="text-sm text-[var(--color-text-primary)]/60">
            Aucun événement pour ces critères.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4">
            {docs.map((item) => (
              <VieParoisseCard key={item.id} item={item} showParoisse={!paroisse} />
            ))}
          </ul>
        )}

        {hasMore && nextCursor ? (
          <div className="mt-6 flex justify-center">
            <Link
              href={`/vie-paroisse?${nextParams.toString()}`}
              className="min-h-[44px] rounded-lg border border-[var(--color-border)] px-6 py-2 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
            >
              Charger plus
            </Link>
          </div>
        ) : null}

        <p className="mt-6 text-xs text-[var(--color-text-primary)]/40">
          Ces informations sont publiées avec le consentement des familles.{' '}
          <Link
            href="/politique-de-confidentialite"
            className="underline underline-offset-2 hover:text-[var(--color-text-primary)]/60"
          >
            Politique de confidentialité
          </Link>
        </p>
      </section>
    </>
  )
}

function buildJsonLd(docs: VieParoisseItem[]) {
  const consenti = (item: VieParoisseItem) => item.consentementPublication ?? false

  const items = docs.slice(0, 20).map((item, index) => {
    const nom = getNomAffiche(item.nomPrincipal, consenti(item))
    const nomAffiche =
      item.type === 'mariage' && item.nomSecondaire
        ? `${nom} et ${getNomAffiche(item.nomSecondaire, consenti(item))}`
        : nom

    const locationName = item.paroisse.nom

    return {
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': item.type === 'deces' ? 'Event' : 'SocialEvent',
        name: nomAffiche,
        startDate: item.dateEvenement,
        eventStatus: 'https://schema.org/EventScheduled',
        location: { '@type': 'Place', name: locationName },
      },
    }
  })

  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Vie de la Paroisse — Nîmes Sud-Ouest',
    numberOfItems: items.length,
    itemListElement: items,
  }
}
