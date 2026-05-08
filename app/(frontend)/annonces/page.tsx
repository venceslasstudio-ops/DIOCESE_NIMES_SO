import type { Metadata } from 'next'
import { Suspense } from 'react'
import AnnoncesFeed from '../../../components/feed/annonces-feed'
import { CategoryFilter } from '../../../components/feed/category-filter'
import { AnnonceCardSkeleton } from '../../../components/feed/annonce-card-skeleton'

export const metadata: Metadata = {
  title: 'Annonces — Paroisses de Nîmes Sud-Ouest',
  description:
    'Toutes les annonces des paroisses catholiques de Nîmes Sud-Ouest : Bethléem, Notre-Dame des Enfants, Caissargues, Saint-Pierre, Saint-Césaire.',
  alternates: {
    canonical: '/annonces',
  },
}

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function AnnoncesPage({ searchParams }: Props) {
  const resolvedParams = await searchParams

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="font-display mb-2 text-3xl font-semibold tracking-tight sm:text-4xl">
        Annonces
      </h1>

      <Suspense fallback={<div className="mt-4 mb-6 h-9" />}>
        <CategoryFilter />
      </Suspense>

      <Suspense
        key={JSON.stringify(resolvedParams)}
        fallback={
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <AnnonceCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <AnnoncesFeed searchParams={resolvedParams} />
      </Suspense>
    </div>
  )
}
