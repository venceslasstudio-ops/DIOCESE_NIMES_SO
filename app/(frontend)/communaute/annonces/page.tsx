import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import PetitesAnnoncesFeed from '../../../../components/communaute/annonces/petites-annonces-feed'
import { CategorieFilter } from '../../../../components/communaute/annonces/categorie-filter'
import { getCurrentUser } from '../../../../lib/auth/getCurrentUser'
import { I } from '../../../../components/design-system/primitives'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Petites Annonces — Entre paroissiens',
  description:
    'Petites annonces entre paroissiens de Nîmes Sud-Ouest : dons, covoiturage, services, ventes, colocations temporaires.',
  alternates: {
    canonical: '/communaute/annonces',
  },
}

export const revalidate = 300

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function PetitesAnnoncesPage({ searchParams }: Props) {
  const resolvedParams = await searchParams
  const user = await getCurrentUser()
  const canPublish =
    user &&
    ['utilisateur-verifie', 'contributeur', 'moderateur', 'pretre', 'super-admin'].includes(
      typeof user.role === 'string' ? user.role : '',
    )

  const justPublished = resolvedParams.published === '1'

  return (
    <div style={{ background: 'var(--c-bg)', minHeight: '100%' }}>
      {/* AppBar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '8px 12px 12px',
          minHeight: 48,
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1
            style={{
              fontSize: 16,
              fontWeight: 600,
              lineHeight: 1.2,
              color: 'var(--c-text)',
              margin: 0,
            }}
          >
            Petites annonces
          </h1>
          <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>Entre paroissiens</div>
        </div>
        {canPublish ? (
          <Link
            href="/communaute/annonces/publier"
            aria-label="Publier une annonce"
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              border: 'none',
              background: 'var(--c-secondary)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              textDecoration: 'none',
            }}
          >
            <I.plus size={18} />
          </Link>
        ) : null}
      </div>

      {justPublished ? (
        <div
          style={{
            margin: '0 16px 10px',
            background: 'color-mix(in srgb, var(--c-secondary) 12%, transparent)',
            color: 'var(--c-secondary)',
            borderRadius: 'var(--r-3)',
            border: '1px solid color-mix(in srgb, var(--c-secondary) 25%, transparent)',
            padding: '10px 14px',
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          Votre annonce a été soumise. Elle sera visible après validation si nécessaire.
        </div>
      ) : null}

      {/* Chips row */}
      <Suspense fallback={<div style={{ height: 40 }} />}>
        <CategorieFilter />
      </Suspense>

      {/* Feed */}
      <div style={{ padding: '14px 16px 96px' }}>
        <Suspense
          key={JSON.stringify(resolvedParams)}
          fallback={
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  style={{
                    background: 'var(--c-surface)',
                    borderRadius: 'var(--r-3)',
                    border: '1px solid var(--c-border)',
                    padding: 12,
                    display: 'flex',
                    gap: 12,
                    height: 114,
                  }}
                  aria-hidden="true"
                >
                  <div
                    style={{
                      width: 90,
                      height: 90,
                      borderRadius: 'var(--r-2)',
                      background: 'var(--c-neutral-100)',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1 }} />
                </div>
              ))}
            </div>
          }
        >
          <PetitesAnnoncesFeed searchParams={resolvedParams} />
        </Suspense>
      </div>
    </div>
  )
}
