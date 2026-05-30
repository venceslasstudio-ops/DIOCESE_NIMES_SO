import type { Metadata } from 'next'
import { Suspense } from 'react'
import { z } from 'zod'
import GroupesFeed from '../../../../components/communaute/groupes/groupes-feed'
import { CategorieFilterGroupes } from '../../../../components/communaute/groupes/categorie-filter-groupes'
import { GroupeCardSkeleton } from '../../../../components/communaute/groupes/groupe-card-skeleton'
import { VALID_PAROISSES } from '../../../../lib/feed/params'
import { VALID_CATEGORIES_GROUPES } from '../../../../lib/groupes/categories'
import { getGroupesFeed } from '../../../../lib/groupes/get-groupes'

export const dynamic = 'force-dynamic'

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
  paroisse: z.enum(VALID_PAROISSES).optional().catch(undefined),
  categorie: z.enum(VALID_CATEGORIES_GROUPES).optional().catch(undefined),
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

  // Count total published groupes for the subtitle
  const { count } = await getGroupesFeed({ paroisse, categorie })

  const subtitle =
    count === 0
      ? 'Aucun groupe'
      : count === 1
        ? "1 groupe dans l'ensemble"
        : `${count} groupes dans l'ensemble`

  return (
    <div>
      {/* AppBar — titre + subtitle + filtre icon */}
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
              fontFamily: 'var(--ff-display)',
              fontSize: 'clamp(26px, 7vw, 32px)',
              fontWeight: 500,
              lineHeight: 1.0,
              letterSpacing: '-0.025em',
              color: 'var(--c-text)',
              margin: 0,
              textWrap: 'balance',
            }}
          >
            Groupes et mouvements
          </h1>
          <div
            style={{
              fontSize: 13,
              color: 'var(--c-text-muted)',
              marginTop: 6,
              lineHeight: 1.5,
            }}
          >
            {subtitle}
          </div>
        </div>
        <svg
          width={20}
          height={20}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          style={{ color: 'var(--c-text)', flexShrink: 0 }}
        >
          <path d="M3 5h18l-7 9v6l-4-2v-4z" />
        </svg>
      </div>

      {/* Category chip filter */}
      <Suspense fallback={<div style={{ height: 38 }} />}>
        <CategorieFilterGroupes />
      </Suspense>

      {/* Grid feed */}
      <Suspense
        key={JSON.stringify({ paroisse, categorie })}
        fallback={
          <div
            style={{
              padding: '16px 16px 24px',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 10,
            }}
          >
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
