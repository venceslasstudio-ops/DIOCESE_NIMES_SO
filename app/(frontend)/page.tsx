import { Suspense } from 'react'
import { VieParoisseSection } from '../../components/vie-paroisse/vie-paroisse-section'
import { VieParoisseVisibility } from '../../components/vie-paroisse/vie-paroisse-visibility'
import AnnoncesFeed from '../../components/feed/annonces-feed'
import { CategoryFilter } from '../../components/feed/category-filter'
import { AnnonceCardSkeleton } from '../../components/feed/annonce-card-skeleton'

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function HomePage({ searchParams }: HomePageProps) {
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

      <VieParoisseVisibility>
        <VieParoisseSection paroisse={typeof resolvedParams.paroisse === 'string' ? resolvedParams.paroisse : null} />
      </VieParoisseVisibility>
    </div>
  )
}
