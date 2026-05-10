import type { Metadata } from 'next'
import { Suspense } from 'react'
import { z } from 'zod'
import GroupesFeed from '../../../../components/communaute/groupes/groupes-feed'
import { CategorieFilterGroupes } from '../../../../components/communaute/groupes/categorie-filter-groupes'
import { GroupeCardSkeleton } from '../../../../components/communaute/groupes/groupe-card-skeleton'
import { VALID_PAROISSES } from '../../../../lib/feed/params'
import { VALID_CATEGORIES_GROUPES } from '../../../../lib/groupes/categories'

export const revalidate = 3600

export function generateMetadata(): Metadata {
  return {
    title: 'Groupes & Mouvements — Paroisses de Nîmes Sud-Ouest',
    description:
      "Découvrez les groupes et mouvements de votre paroisse : chorale, scouts, catéchèse, Équipes Notre-Dame, et bien d'autres.",
    alternates: {
      canonical: '/communaute/groupes',
    },
  }
}

const GroupesParamsSchema = z.object({
  paroisse: z
    .enum(VALID_PAROISSES)
    .optional()
    .catch(undefined),
  categorie: z
    .enum(VALID_CATEGORIES_GROUPES)
    .optional()
    .catch(undefined),
})

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function GroupesPage({ searchParams }: Props) {
  const resolvedParams = await searchParams
  const parsed = GroupesParamsSchema.safeParse({
    paroisse: resolvedParams.paroisse,
    categorie: resolvedParams.categorie,
  })
  const paroisse = parsed.success ? parsed.data.paroisse : undefined
  const categorie = parsed.success ? parsed.data.categorie : undefined

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="font-display mb-2 text-3xl font-semibold tracking-tight sm:text-4xl">
        Groupes & Mouvements
      </h1>
      <p className="text-muted-foreground mb-4 text-sm">
        Découvrez les groupes et mouvements de votre paroisse et trouvez comment vous impliquer.
      </p>

      <Suspense fallback={<div className="mt-4 mb-6 h-9" />}>
        <CategorieFilterGroupes />
      </Suspense>

      <Suspense
        key={JSON.stringify({ paroisse, categorie })}
        fallback={
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <GroupeCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <GroupesFeed paroisse={paroisse} categorie={categorie} />
      </Suspense>
    </div>
  )
}
