import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'

import { RechercheInput } from './recherche-input'
import { RechercheFacets } from './recherche-facets'
import { SearchResultsClient } from './search-results-client'

export const dynamic = 'force-dynamic'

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

export default function RecherchePage() {
  return (
    <main id="main-content" style={{ paddingBottom: 90 }}>
      <h1 className="sr-only">Recherche</h1>
      {/* Search bar row : back chevron + functional input + voice */}
      <div
        style={{
          padding: '8px 12px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <Link
          href="/"
          aria-label="Retour à l'accueil"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 36,
            height: 36,
            borderRadius: 18,
            border: 'none',
            background: 'transparent',
            textDecoration: 'none',
            color: 'var(--c-text)',
            flexShrink: 0,
          }}
        >
          <svg
            width={20}
            height={20}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m15 6-6 6 6 6" />
          </svg>
        </Link>

        <Suspense
          fallback={
            <div
              style={{
                flex: 1,
                height: 40,
                borderRadius: 'var(--r-pill)',
                background: 'var(--c-neutral-100)',
              }}
              aria-hidden="true"
            />
          }
        >
          <RechercheInput />
        </Suspense>
      </div>

      {/* Facet chips — clickable */}
      <Suspense
        fallback={
          <div style={{ height: 38, padding: '0 16px 12px' }} aria-hidden="true" />
        }
      >
        <RechercheFacets />
      </Suspense>

      {/* Results — client-side with engine + highlight */}
      <div style={{ padding: '0 16px', paddingBottom: 90 }}>
        <Suspense
          fallback={
            <div
              aria-busy="true"
              style={{ display: 'flex', justifyContent: 'center', padding: '32px 0' }}
            >
              <span className="sr-only">Chargement des résultats…</span>
              <div
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  border: '2px solid var(--c-secondary)',
                  borderTopColor: 'transparent',
                  animation: 'spin 0.8s linear infinite',
                }}
              />
            </div>
          }
        >
          <SearchResultsClient />
        </Suspense>
      </div>
    </main>
  )
}
