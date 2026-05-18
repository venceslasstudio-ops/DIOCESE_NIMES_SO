import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { headers } from 'next/headers'

import { getBySlug, getAllPublicSlugs } from '@/lib/equipe/get-by-slug'
import { buildPageMetadata } from '@/lib/seo/build-page-metadata'
import { buildPerson, buildBreadcrumb } from '@/lib/seo/schema'
import { stringifyJsonLd } from '@/lib/seo/stringify-json-ld'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { getParoisseColor } from '@/lib/equipe/paroisse-color'
import { sanitizeBioHtml } from '@/lib/profile/sanitize-bio'

import { AppBar, Avatar, Display, I } from '@/components/design-system/primitives'
import { EquipeProfileTracker } from '@/components/equipe/equipe-profile-tracker'
import { EquipeContactForm } from '@/components/equipe/equipe-contact-form'

export const dynamic = 'force-dynamic'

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

  logger.debug({ slug, durationMs: Date.now() - startMs }, 'equipe.profile_view')

  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')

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

  // Paroisses à afficher
  const paroisses =
    user.paroissesAffichagePublic && user.paroissesAffichagePublic.length > 0
      ? user.paroissesAffichagePublic
      : user.paroissesContrib && user.paroissesContrib.length > 0
        ? user.paroissesContrib
        : user.paroisse
          ? [user.paroisse]
          : []

  // Ordination year
  const anneOrdination = user.dateOrdination ? new Date(user.dateOrdination).getFullYear() : null

  // Bio
  const rawBio = user.bioPublique ?? user.bio ?? null
  const bioHtml = rawBio ? sanitizeBioHtml(rawBio) : null

  // Missions depuis champsCustom (JSON libre)
  const champsCustom = user.champsCustom as Record<string, string> | null | undefined
  const missionsList: string[] = []
  if (champsCustom) {
    const raw = champsCustom.missions
    if (typeof raw === 'string' && raw.trim()) {
      missionsList.push(
        ...raw
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
      )
    }
  }

  // Avatar color: primary paroisse color
  const primaryParoisse = paroisses[0] ?? null
  const avatarColor = getParoisseColor(primaryParoisse?.slug)

  return (
    <div>
      <EquipeProfileTracker slug={slug} />
      <script
        nonce={nonce}
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: stringifyJsonLd(jsonLd) }}
      />

      {/* AppBar */}
      <AppBar title="" action={<I.share size={20} aria-label="Partager" />} />

      {/* Hero — centered */}
      <div style={{ padding: '0 20px', textAlign: 'center', marginTop: 10 }}>
        {/* Avatar */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Avatar name={user.nom} size={120} color={avatarColor} src={user.photoUrl ?? undefined} />
        </div>

        {/* Nom */}
        <Display size={26} style={{ marginTop: 14 }}>
          {user.nom}
        </Display>

        {/* Fonction · ordonné en XX */}
        <div style={{ fontSize: 13, color: 'var(--c-text-muted)', marginTop: 6 }}>
          {user.jobTitle ?? ''}
          {anneOrdination ? ` · ordonné en ${String(anneOrdination)}` : ''}
        </div>

        {/* Paroisse pills */}
        {paroisses.length > 0 ? (
          <div
            style={{
              marginTop: 12,
              display: 'flex',
              gap: 6,
              justifyContent: 'center',
              flexWrap: 'wrap',
            }}
            aria-label="Paroisses"
          >
            {paroisses.map((p) => {
              const c = getParoisseColor(p.slug)
              return (
                <span key={p.id} className="pill" style={{ fontSize: 11, padding: '3px 8px' }}>
                  <span
                    className="dot"
                    style={{ background: c, width: 6, height: 6 }}
                    aria-hidden="true"
                  />
                  {p.nom}
                </span>
              )
            })}
          </div>
        ) : null}
      </div>

      {/* À propos */}
      {bioHtml ? (
        <div style={{ padding: '20px 20px 0' }}>
          <span className="micro">À propos</span>
          <div
            style={{
              fontSize: 14.5,
              lineHeight: 1.65,
              marginTop: 8,
              color: 'var(--c-text)',
              fontFamily: 'var(--ff-display)',
            }}
            dangerouslySetInnerHTML={{ __html: bioHtml }}
          />
        </div>
      ) : null}

      {/* Missions */}
      {missionsList.length > 0 ? (
        <div style={{ padding: '20px 16px 0' }}>
          <div className="card" style={{ padding: 14 }}>
            <span className="micro">Missions</span>
            <div
              style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}
              role="list"
              aria-label="Missions"
            >
              {missionsList.map((mission) => (
                <div
                  key={mission}
                  role="listitem"
                  style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}
                >
                  <I.check size={14} color="var(--c-secondary)" aria-hidden="true" />
                  {mission}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Contact via paroisse */}
      <div style={{ padding: '20px 16px 24px' }}>
        <EquipeContactForm destinataireNom={user.nom} destinataireSlug={slug} />
      </div>
    </div>
  )
}
