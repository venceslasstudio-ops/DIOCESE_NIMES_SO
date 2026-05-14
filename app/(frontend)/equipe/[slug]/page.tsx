import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { headers } from 'next/headers'

import { getBySlug, getAllPublicSlugs } from '@/lib/equipe/get-by-slug'
import { getHomeliesByAuthor } from '@/lib/equipe/get-homelies-by-author'
import { getAnnoncesByAuthor } from '@/lib/equipe/get-annonces-by-author'
import { buildPageMetadata } from '@/lib/seo/build-page-metadata'
import { buildPerson, buildBreadcrumb } from '@/lib/seo/schema'
import { stringifyJsonLd } from '@/lib/seo/stringify-json-ld'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

import { EapHero } from '@/components/equipe/eap-hero'
import { EapBioRenderer } from '@/components/equipe/eap-bio-renderer'
import { EapPublicContact } from '@/components/equipe/eap-public-contact'
import { EapRecentHomelies } from '@/components/equipe/eap-recent-homelies'
import { EapRecentAnnonces } from '@/components/equipe/eap-recent-annonces'
import { EquipeProfileTracker } from '@/components/equipe/equipe-profile-tracker'

export const revalidate = 3600

export async function generateStaticParams() {
  const slugs = await getAllPublicSlugs()
  return slugs.map((slug) => ({ slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const user = await getBySlug(slug)
  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')
  const canonical = `${siteUrl}/equipe/${slug}`

  if (!user) {
    return buildPageMetadata({
      title: 'Profil — Nîmes Sud-Ouest',
      canonical,
    })
  }

  const title = `${user.nom}${user.jobTitle ? ` — ${user.jobTitle}` : ''} — Paroisse Nîmes Sud-Ouest`
  const description =
    (user.bioPublique ?? user.bio ?? '').slice(0, 150) ||
    `${user.nom}${user.jobTitle ? `, ${user.jobTitle}` : ''} à la paroisse.`

  return buildPageMetadata({
    title: title.slice(0, 60),
    description: description.slice(0, 160),
    canonical,
    image: user.photoUrl,
    imageAlt: `Photo de ${user.nom}`,
    type: 'profile',
  })
}

interface Props {
  params: Promise<{ slug: string }>
}

export default async function EquipeSlugPage({ params }: Props) {
  const { slug } = await params
  const nonce = (await headers()).get('x-middleware-request-x-nonce') ?? undefined
  const startMs = Date.now()

  const user = await getBySlug(slug)
  if (!user) {
    notFound()
  }

  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')

  const [homelies, annonces] = await Promise.all([
    user.role === 'pretre' ? getHomeliesByAuthor(user.nom) : Promise.resolve([]),
    ['pretre', 'contributeur', 'super-admin', 'moderateur'].includes(user.role)
      ? getAnnoncesByAuthor(user.id)
      : Promise.resolve([]),
  ])

  logger.debug({ slug, durationMs: Date.now() - startMs }, 'equipe.profile_view')

  const personSchema = buildPerson({
    name: user.nom,
    url: `${siteUrl}/equipe/${slug}`,
    jobTitle: user.jobTitle,
    image: user.photoUrl,
    description: user.bioPublique ?? user.bio ?? null,
    affiliation: user.paroisse
      ? { name: user.paroisse.nom, url: `${siteUrl}/paroisses/${user.paroisse.slug}` }
      : null,
  })

  const breadcrumbSchema = buildBreadcrumb([
    { name: 'Accueil', item: siteUrl },
    { name: 'Équipe', item: `${siteUrl}/equipe` },
    { name: user.nom, item: `${siteUrl}/equipe/${slug}` },
  ])

  const jsonLd = [personSchema, breadcrumbSchema]

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 md:py-12">
      <EquipeProfileTracker slug={slug} />
      <script
        nonce={nonce}
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: stringifyJsonLd(jsonLd) }}
      />

      <div className="space-y-10">
        <EapHero user={user} />
        <EapBioRenderer user={user} />

        {homelies.length > 0 ? <EapRecentHomelies homelies={homelies} /> : null}
        {annonces.length > 0 ? <EapRecentAnnonces annonces={annonces} /> : null}

        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="md:col-span-2">
            <EapPublicContact user={user} />
          </div>
        </div>

        <div className="pt-4">
          <Link
            href="/equipe"
            className="inline-flex items-center gap-1 text-sm font-medium text-[var(--color-primary)] hover:underline focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            ← Voir toute l&apos;équipe
          </Link>
        </div>
      </div>
    </main>
  )
}
