import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import PetitesAnnoncesFeed from '../../../../components/communaute/annonces/petites-annonces-feed'
import { CategorieFilter } from '../../../../components/communaute/annonces/categorie-filter'
import { PetiteAnnonceCardSkeleton } from '../../../../components/communaute/annonces/petite-annonce-card-skeleton'
import { getCurrentUser } from '../../../../lib/auth/getCurrentUser'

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
    <div className="mx-auto max-w-6xl px-4 py-6">
      {justPublished ? (
        <div className="bg-primary/10 text-primary mb-4 rounded-lg border border-primary/20 px-4 py-3 text-sm font-medium">
          Votre annonce a été soumise avec succès. Elle sera visible après validation si nécessaire.
        </div>
      ) : null}

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Petites Annonces
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">Entre paroissiens</p>
        </div>
        {canPublish ? (
          <Link
            href="/communaute/annonces/publier"
            className="bg-primary text-primary-foreground focus-visible:outline-primary inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold shadow transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Publier une annonce
          </Link>
        ) : null}
      </div>

      <Suspense fallback={<div className="mt-4 mb-6 h-9" />}>
        <CategorieFilter />
      </Suspense>

      <Suspense
        key={JSON.stringify(resolvedParams)}
        fallback={
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <PetiteAnnonceCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <PetitesAnnoncesFeed searchParams={resolvedParams} />
      </Suspense>
    </div>
  )
}
