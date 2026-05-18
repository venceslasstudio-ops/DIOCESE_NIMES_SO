import type { Metadata } from 'next'
import { Suspense } from 'react'
import AnnoncesFeed from '../../../components/feed/annonces-feed'
import { CategoryFilter } from '../../../components/feed/category-filter'
import { AnnonceCardSkeleton } from '../../../components/feed/annonce-card-skeleton'
import { AnnoncesAppBar } from '../../../components/annonces/annonces-app-bar'

export const dynamic = 'force-dynamic'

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
    <div style={{ paddingBottom: 90 }}>
      <h1 className="sr-only">Annonces</h1>
      {/* AppBar canvas-style */}
      <AnnoncesAppBar />

      {/* Chips filter row */}
      <Suspense fallback={<div style={{ height: 44 }} />}>
        <CategoryFilter />
      </Suspense>

      {/* Feed */}
      <div style={{ padding: '0 16px' }}>
        <Suspense
          key={JSON.stringify(resolvedParams)}
          fallback={
            <div className="flex flex-col gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <AnnonceCardSkeleton key={i} />
              ))}
            </div>
          }
        >
          <AnnoncesFeed searchParams={resolvedParams} />
        </Suspense>
      </div>
    </div>
  )
}
