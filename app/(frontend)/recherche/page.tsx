import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'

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

export default async function RecherchePage({ searchParams }: PageProps) {
  const params = await searchParams
  const q = typeof params.q === 'string' ? params.q : ''

  return (
    <main id="main-content" style={{ paddingBottom: 90 }}>
      <h1 className="sr-only">Recherche</h1>
      {/* Search bar row */}
      <div
        style={{
          padding: '8px 12px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        {/* Back button */}
        <Link
          href="/"
          aria-label="Retour"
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

        {/* Search input wrapper (visual pill) */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 14px',
            borderRadius: 'var(--r-pill)',
            background: 'var(--c-neutral-100)',
          }}
        >
          {/* search icon */}
          <svg
            width={16}
            height={16}
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--c-text-muted)"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{ flexShrink: 0 }}
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          {/* Actual input — visually transparent but functional */}
          <noscript>
            <form method="GET" action="/recherche" style={{ flex: 1 }}>
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Rechercher…"
                aria-label="Rechercher dans le site"
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontSize: 14,
                  color: 'var(--c-text)',
                  outline: 'none',
                  width: '100%',
                }}
              />
            </form>
          </noscript>
          <span
            style={{ flex: 1, fontSize: 14, color: q ? 'var(--c-text)' : 'var(--c-text-muted)' }}
          >
            {q || 'Rechercher…'}
          </span>
          {/* mic icon */}
          <svg
            width={16}
            height={16}
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--c-secondary)"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{ flexShrink: 0 }}
          >
            <rect x="9" y="3" width="6" height="12" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
          </svg>
        </div>
      </div>

      {/* Facet chips row */}
      <div
        style={{
          display: 'flex',
          gap: 6,
          padding: '0 16px 12px',
          overflowX: 'auto',
          scrollbarWidth: 'none',
        }}
      >
        {(['Tout', 'Annonces', 'Homélies', 'Événements', 'Démarches', 'Groupes'] as const).map(
          (label, i) => (
            <span
              key={label}
              className="pill"
              style={
                i === 0
                  ? {
                      background: 'var(--c-secondary)',
                      color: 'var(--c-neutral-50)',
                      borderColor: 'var(--c-secondary)',
                      flexShrink: 0,
                    }
                  : { flexShrink: 0 }
              }
            >
              {label}
            </span>
          ),
        )}
      </div>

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
