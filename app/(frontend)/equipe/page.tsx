import type { Metadata } from 'next'
import { Suspense } from 'react'
import { headers } from 'next/headers'

import { getAllTeamMembers } from '@/lib/equipe/get-all-team-members'
import { groupByParoisse } from '@/lib/equipe/group-by-paroisse'
import { getAllParoisses } from '@/lib/payload/getParoisses'
import { getBranding } from '@/lib/payload/getBranding'
import { buildPageMetadata } from '@/lib/seo/build-page-metadata'
import { buildBreadcrumb } from '@/lib/seo/schema'
import { stringifyJsonLd } from '@/lib/seo/stringify-json-ld'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

import { EquipeFilterBar } from '@/components/equipe/equipe-filter-bar'
import { EquipeGridClient } from '@/components/equipe/equipe-grid-client'
import { EquipeGroupSection } from '@/components/equipe/equipe-group-section'

export const revalidate = 1800

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')
  const branding = await getBranding().catch(() => null)
  return buildPageMetadata({
    title: 'Notre équipe — Prêtres, diacres, responsables EAP — Nîmes Sud-Ouest',
    description:
      "Découvrez l'équipe pastorale des 5 paroisses du pôle Nîmes Sud-Ouest : prêtres, diacres, religieux et responsables EAP au service de la communauté.",
    canonical: `${siteUrl}/equipe`,
    image: branding?.ogDefaultImageUrl ?? null,
  })
}

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const VALID_CATEGORIES = new Set<string>(['tous', 'pretre', 'diacre', 'religieux', 'eap', 'laic'])

function normalizeParam(value: string | string[] | undefined): string {
  if (typeof value !== 'string') return ''
  return value.toLowerCase().trim()
}

export default async function EquipePage({ searchParams }: Props) {
  const params = await searchParams
  const nonce = (await headers()).get('x-middleware-request-x-nonce') ?? undefined
  const startMs = Date.now()

  const rawParoisse = normalizeParam(params.paroisse)
  const rawCategorie = normalizeParam(params.categorie)

  const activeParoisse = rawParoisse || 'toutes'
  const activeCategorie = VALID_CATEGORIES.has(rawCategorie) ? rawCategorie : 'tous'

  const [members, paroisses] = await Promise.all([getAllTeamMembers(), getAllParoisses()])

  const validParoisseSlugs = new Set(paroisses.map((p) => p.slug))
  const safeParoisse = validParoisseSlugs.has(activeParoisse) ? activeParoisse : 'toutes'

  const isDefaultView = safeParoisse === 'toutes' && activeCategorie === 'tous'

  let filteredMembers = members

  if (safeParoisse !== 'toutes') {
    filteredMembers = filteredMembers.filter((m) => {
      if (m.paroisse?.slug === safeParoisse) return true
      if (m.paroissesAffichagePublic?.some((p) => p.slug === safeParoisse)) return true
      return false
    })
  }

  if (activeCategorie !== 'tous') {
    filteredMembers = filteredMembers.filter((m) => m.categoriePastorale === activeCategorie)
  }

  logger.debug(
    {
      filterParoisse: safeParoisse,
      filterCategorie: activeCategorie,
      count: filteredMembers.length,
      durationMs: Date.now() - startMs,
    },
    'equipe.list_view',
  )

  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')

  const breadcrumbSchema = buildBreadcrumb([
    { name: 'Accueil', item: siteUrl },
    { name: 'Équipe', item: `${siteUrl}/equipe` },
  ])

  const itemListSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: filteredMembers.map((m, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Person',
        name: m.nom,
        url: `${siteUrl}/equipe/${m.slug ?? ''}`,
        ...(m.jobTitle ? { jobTitle: m.jobTitle } : {}),
        ...(m.photoUrl ? { image: m.photoUrl } : {}),
      },
    })),
  }

  const jsonLd = [itemListSchema, breadcrumbSchema]

  return (
    <div className="mx-auto max-w-6xl px-4">
      <script
        nonce={nonce}
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: stringifyJsonLd(jsonLd) }}
      />

      <div className="py-8 md:py-12">
        <h1 className="text-center text-3xl font-semibold tracking-tight text-[var(--color-text-primary)] md:text-4xl">
          Notre équipe
        </h1>
        <p className="mt-2 text-center text-base text-[var(--color-text-primary)]/70">
          Au service des 5 paroisses du pôle Nîmes Sud-Ouest.
        </p>
      </div>

      <Suspense fallback={<div className="h-14" aria-hidden="true" />}>
        <EquipeFilterBar activeParoisse={safeParoisse} activeCategorie={activeCategorie} />
      </Suspense>

      <div className="pt-6 pb-12">
        <p className="sr-only" aria-live="polite">
          {filteredMembers.length} personne{filteredMembers.length > 1 ? 's' : ''} affichée
          {filteredMembers.length > 1 ? 's' : ''}
        </p>

        {isDefaultView ? (
          <DefaultView members={filteredMembers} paroisses={paroisses} />
        ) : (
          <EquipeGridClient members={filteredMembers} />
        )}
      </div>
    </div>
  )
}

function DefaultView({
  members,
  paroisses,
}: {
  members: Awaited<ReturnType<typeof getAllTeamMembers>>
  paroisses: Awaited<ReturnType<typeof getAllParoisses>>
}) {
  const paroisseOrder = paroisses.map((p) => p.slug)
  const { groups, transverse, order } = groupByParoisse(members, paroisseOrder)

  return (
    <div>
      {order.map((slug) => {
        const paroisse = paroisses.find((p) => p.slug === slug)
        const groupMembers = groups[slug]
        if (!groupMembers || groupMembers.length === 0) return null
        return (
          <EquipeGroupSection key={slug} title={paroisse?.nom ?? slug} members={groupMembers} />
        )
      })}
      {transverse.length > 0 ? (
        <EquipeGroupSection title="Au service de l'ensemble pastoral" members={transverse} />
      ) : null}
    </div>
  )
}
