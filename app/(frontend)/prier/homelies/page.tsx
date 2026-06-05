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
        className="text-muted-foreground mb-3 flex items-center text-xs"
        aria-label="Fil d'ariane"
      >
        <Link href="/prier" className="hover:text-foreground transition-colors">
          Prier
        </Link>
        <ChevronRight className="mx-1 h-3.5 w-3.5" />
        <span aria-current="page">Homélies</span>
      </nav>

      <h1
        className="font-display mb-1"
        style={{
          fontSize: 'clamp(28px, 7vw, 40px)',
          fontWeight: 500,
          lineHeight: 1.0,
          letterSpacing: '-0.025em',
          color: 'var(--c-text)',
          textWrap: 'balance',
        }}
      >
        Homélies
      </h1>
      <p
        style={{
          fontSize: 14,
          color: 'var(--c-text-muted)',
          marginTop: 8,
          marginBottom: 0,
          lineHeight: 1.5,
          maxWidth: '60ch',
        }}
      >
        Les textes et enregistrements de nos prêtres, par date et par paroisse.
      </p>

      <Suspense fallback={<div className="mt-6 mb-6 h-9" />}>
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
