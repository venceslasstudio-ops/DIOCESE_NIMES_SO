import type { Metadata } from 'next'
import { Suspense } from 'react'

import { SearchResultsClient } from './search-results-client'

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams
  const q = typeof params.q === 'string' ? params.q : ''

  return {
    title: q ? `Résultats pour "${q}"` : 'Recherche',
    robots: { index: false },
  }
}

export default async function RecherchePage({ searchParams }: PageProps) {
  const params = await searchParams
  const q = typeof params.q === 'string' ? params.q : ''

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8">
      <noscript>
        <form method="GET" action="/recherche" className="mb-8 flex gap-2">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Rechercher..."
            aria-label="Rechercher dans le site"
            className="border-border bg-muted/40 flex-1 rounded-lg border px-4 py-2 text-sm"
          />
          <button
            type="submit"
            className="bg-primary text-primary-foreground rounded-lg px-4 py-2 text-sm"
          >
            Rechercher
          </button>
        </form>
      </noscript>

      <header className="mb-8">
        {q ? (
          <>
            <h1 className="font-display text-2xl font-bold">Résultats pour «&nbsp;{q}&nbsp;»</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Parcourez les annonces, homélies, événements et groupes de toutes les paroisses.
            </p>
          </>
        ) : (
          <h1 className="font-display text-2xl font-bold">Recherche</h1>
        )}
      </header>

      <Suspense
        fallback={
          <div aria-busy="true" className="flex justify-center py-16">
            <span className="sr-only">Chargement des résultats...</span>
            <div className="border-primary h-8 w-8 animate-spin rounded-full border-2 border-t-transparent" />
          </div>
        }
      >
        <SearchResultsClient />
      </Suspense>
    </div>
  )
}
