import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import HomeliesFeed from '../../../../components/prier/homelies/homelies-feed'
import { HomeliesFilters } from '../../../../components/prier/homelies/homelies-filters'
import { HomelieCardSkeleton } from '../../../../components/prier/homelies/homelie-card-skeleton'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Homélies — Paroisses de Nîmes Sud-Ouest',
  description:
    'Retrouvez toutes les anciennes homélies des prêtres des paroisses catholiques de Nîmes Sud-Ouest (Bethléem, Notre-Dame des Enfants, Caissargues, Saint-Pierre, Saint-Césaire).',
  alternates: {
    canonical: '/prier/homelies',
  },
}

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function HomeliesPage({ searchParams }: Props) {
  const resolvedParams = await searchParams

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <nav
        className="text-muted-foreground mb-4 flex items-center text-sm"
        aria-label="Fil d'ariane"
      >
        <Link href="/prier" className="hover:text-foreground transition-colors">
          Prier
        </Link>
        <ChevronRight className="mx-2 h-4 w-4" />
        <span className="text-foreground font-medium" aria-current="page">
          Homélies
        </span>
      </nav>

      <h1 className="font-display mb-2 text-3xl font-semibold tracking-tight sm:text-4xl">
        Homélies
      </h1>

      <Suspense fallback={<div className="mt-4 mb-6 h-9" />}>
        <HomeliesFilters />
      </Suspense>

      <Suspense
        key={JSON.stringify(resolvedParams)}
        fallback={
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <HomelieCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <HomeliesFeed searchParams={resolvedParams} />
      </Suspense>
    </div>
  )
}
