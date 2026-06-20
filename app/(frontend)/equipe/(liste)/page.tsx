import type { Metadata } from 'next'
import Link from 'next/link'
import { headers } from 'next/headers'

import { getAllTeamMembers } from '@/lib/equipe/get-all-team-members'
import { getAllParoisses } from '@/lib/payload/getParoisses'
import { getBranding } from '@/lib/payload/getBranding'
import { buildPageMetadata } from '@/lib/seo/build-page-metadata'
import { buildBreadcrumb } from '@/lib/seo/schema'
import { stringifyJsonLd } from '@/lib/seo/stringify-json-ld'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { getParoisseColor } from '@/lib/equipe/paroisse-color'

import { SectionHead, Avatar } from '@/components/design-system/primitives'
import { EngagementHero } from '@/components/cluster-engagement/engagement-hero'
import type { TeamMember } from '@/lib/equipe/get-all-team-members'

export const dynamic = 'force-dynamic'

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

const CATEGORIES = [
  { label: 'Toutes', value: 'tous' },
  { label: 'Prêtres', value: 'pretre' },
  { label: 'Diacres', value: 'diacre' },
  { label: 'Religieux', value: 'religieux' },
  { label: 'EAP', value: 'eap' },
  { label: 'Laïcs', value: 'laic' },
] as const

type CategorieValue = (typeof CATEGORIES)[number]['value']

const VALID_CATEGORIES = new Set<string>(['tous', 'pretre', 'diacre', 'religieux', 'eap', 'laic'])

function normalizeParam(value: string | string[] | undefined): string {
  if (typeof value !== 'string') return ''
  return value.toLowerCase().trim()
}

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

// ─── PersonCard ─────────────────────────────────────────────────────────────

interface PersonCardProps {
  member: TeamMember
  taille?: 'm' | 'l'
}

function PersonCard({ member, taille = 'm' }: PersonCardProps) {
  const paroisse = member.paroissesAffichagePublic?.[0] ?? member.paroisse ?? null
  const color = getParoisseColor(paroisse?.slug)
  const avatarSize = taille === 'l' ? 64 : 56

  return (
    <Link
      href={`/equipe/${member.slug ?? ''}`}
      aria-label={`Voir le profil de ${member.nom}${member.jobTitle ? `, ${member.jobTitle}` : ''}`}
      style={{
        padding: 12,
        borderRadius: 'var(--r-3)',
        background: 'var(--c-surface)',
        border: '1px solid var(--c-border)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 8,
        textAlign: 'center',
        textDecoration: 'none',
        color: 'inherit',
      }}
    >
      <Avatar
        name={member.nom}
        size={avatarSize}
        color={color}
        src={member.photoUrl ?? undefined}
      />
      <div>
        <div
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 14,
            fontWeight: 500,
            lineHeight: 1.2,
          }}
        >
          {member.nom}
        </div>
        {member.jobTitle ? (
          <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 3 }}>
            {member.jobTitle}
          </div>
        ) : null}
        {paroisse ? (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              marginTop: 6,
              fontSize: 11,
              color: 'var(--c-text-muted)',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: color,
                flexShrink: 0,
              }}
            />
            {paroisse.nom}
          </div>
        ) : null}
      </div>
    </Link>
  )
}

// ─── DeanCard ────────────────────────────────────────────────────────────────

function DeanCard({ member }: { member: TeamMember }) {
  const paroisses =
    member.paroissesAffichagePublic && member.paroissesAffichagePublic.length > 0
      ? member.paroissesAffichagePublic
      : member.paroisse
        ? [member.paroisse]
        : []

  return (
    <Link
      href={`/equipe/${member.slug ?? ''}`}
      aria-label={`Voir le profil de ${member.nom}`}
      style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
    >
      <div className="card" style={{ padding: 16, display: 'flex', gap: 14, alignItems: 'center' }}>
        <Avatar
          name={member.nom}
          size={72}
          color="var(--c-secondary)"
          src={member.photoUrl ?? undefined}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: 'var(--ff-display)', fontSize: 18, fontWeight: 500 }}>
            {member.nom}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
            {member.jobTitle ?? 'Curé de l’ensemble pastoral'}
          </div>
          {paroisses.length > 0 ? (
            <div
              style={{ display: 'flex', gap: 4, marginTop: 8, flexWrap: 'wrap' }}
              aria-label="Paroisses"
            >
              {paroisses.map((p) => (
                <span key={p.id} className="pill" style={{ fontSize: 9.5, padding: '2px 6px' }}>
                  {p.nom}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </Link>
  )
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default async function EquipePage({ searchParams }: Props) {
  const params = await searchParams
  const nonce = (await headers()).get('x-middleware-request-x-nonce') ?? undefined
  const startMs = Date.now()

  const rawCategorie = normalizeParam(params.categorie)
  const activeCategorie: CategorieValue = (
    VALID_CATEGORIES.has(rawCategorie) ? rawCategorie : 'tous'
  ) as CategorieValue

  const [members, paroisses] = await Promise.all([getAllTeamMembers(), getAllParoisses()])

  logger.debug(
    {
      filterCategorie: activeCategorie,
      count: members.length,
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
    itemListElement: members.map((m, index) => ({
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

  // Regroupement par catégorie pour l'affichage par défaut
  const filteredMembers =
    activeCategorie === 'tous'
      ? members
      : members.filter((m) => m.categoriePastorale === activeCategorie)

  // Curé doyen : prêtre avec ordreAffichage le plus bas ou tag "doyen"
  const pretres = filteredMembers.filter((m) => m.categoriePastorale === 'pretre')
  const diacres = filteredMembers.filter((m) => m.categoriePastorale === 'diacre')
  const religieux = filteredMembers.filter((m) => m.categoriePastorale === 'religieux')
  const eap = filteredMembers.filter((m) => m.categoriePastorale === 'eap')
  const laics = filteredMembers.filter((m) => m.categoriePastorale === 'laic')

  // Premier prêtre = curé doyen (trié par ordreAffichage)
  const [deanMember, ...otherPretres] = pretres

  // En vue "tous" on montre la structure canonique ; sinon vue filtrée plate
  const isDefaultView = activeCategorie === 'tous'

  return (
    <div>
      <h1 className="sr-only">Équipe pastorale</h1>
      <script
        nonce={nonce}
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: stringifyJsonLd(jsonLd) }}
      />

      <EngagementHero
        illustration="maisonCarree"
        eyebrow="Ensemble pastoral"
        title="L'équipe"
        subtitle="Les prêtres, diacres, religieux et laïcs engagés au service des cinq paroisses."
      />

      {/* Conteneur centré : évite les cartes étirées edge-to-edge en desktop
          (le hero reste pleine largeur au-dessus). */}
      <div style={{ maxWidth: 1000, marginInline: 'auto' }}>
        {/* Category chips */}
        <div style={{ padding: '8px 16px 0' }}>
          <nav
            aria-label="Catégories de l'équipe"
            style={{ display: 'flex', gap: 6, overflowX: 'auto', scrollbarWidth: 'none' }}
          >
            {CATEGORIES.map((cat) => {
              const isActive = activeCategorie === cat.value
              return (
                <Link
                  key={cat.value}
                  href={cat.value === 'tous' ? '/equipe' : `/equipe?categorie=${cat.value}`}
                  className="pill"
                  style={
                    isActive
                      ? {
                          background: 'var(--c-secondary)',
                          color: 'var(--c-neutral-50)',
                          borderColor: 'var(--c-secondary)',
                          textDecoration: 'none',
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                        }
                      : {
                          textDecoration: 'none',
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                        }
                  }
                  aria-current={isActive ? 'page' : undefined}
                >
                  {cat.label}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Content */}
        <div style={{ paddingBottom: 90 }}>
          {isDefaultView ? (
            <>
              {/* Curé doyen */}
              {deanMember ? (
                <>
                  <SectionHead>Curé doyen</SectionHead>
                  <div style={{ padding: '0 16px' }}>
                    <DeanCard member={deanMember} />
                  </div>
                </>
              ) : null}

              {/* Prêtres */}
              {otherPretres.length > 0 ? (
                <>
                  <SectionHead>Prêtres</SectionHead>
                  <div
                    style={{
                      padding: '0 16px',
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: 10,
                    }}
                  >
                    {otherPretres.map((m) => (
                      <PersonCard key={m.id} member={m} taille="l" />
                    ))}
                  </div>
                </>
              ) : null}

              {/* Diacres */}
              {diacres.length > 0 ? (
                <>
                  <SectionHead>Diacres</SectionHead>
                  <div
                    style={{
                      padding: '0 16px',
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: 10,
                    }}
                  >
                    {diacres.map((m) => (
                      <PersonCard key={m.id} member={m} />
                    ))}
                  </div>
                </>
              ) : null}

              {/* Religieux */}
              {religieux.length > 0 ? (
                <>
                  <SectionHead>Religieux</SectionHead>
                  <div
                    style={{
                      padding: '0 16px',
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: 10,
                    }}
                  >
                    {religieux.map((m) => (
                      <PersonCard key={m.id} member={m} />
                    ))}
                  </div>
                </>
              ) : null}

              {/* EAP */}
              {eap.length > 0 ? (
                <>
                  <SectionHead>{"EAP · Équipe d'Animation Pastorale"}</SectionHead>
                  <div
                    style={{
                      padding: '0 16px 24px',
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr 1fr',
                      gap: 10,
                    }}
                  >
                    {eap.map((m) => (
                      <PersonCard key={m.id} member={m} />
                    ))}
                  </div>
                </>
              ) : null}

              {/* Laïcs */}
              {laics.length > 0 ? (
                <>
                  <SectionHead>Laïcs engagés</SectionHead>
                  <div
                    style={{
                      padding: '0 16px 24px',
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr 1fr',
                      gap: 10,
                    }}
                  >
                    {laics.map((m) => (
                      <PersonCard key={m.id} member={m} />
                    ))}
                  </div>
                </>
              ) : null}

              {pretres.length === 0 && eap.length === 0 && laics.length === 0 ? (
                <p
                  style={{
                    textAlign: 'center',
                    padding: '40px 16px',
                    fontSize: 13.5,
                    color: 'var(--c-text-muted)',
                  }}
                >
                  {"Aucun membre de l'équipe disponible pour le moment."}
                </p>
              ) : null}
            </>
          ) : (
            <>
              {/* Vue filtrée par catégorie */}
              {filteredMembers.length > 0 ? (
                <>
                  <SectionHead>
                    {CATEGORIES.find((c) => c.value === activeCategorie)?.label}
                  </SectionHead>
                  <div
                    style={{
                      padding: '0 16px 24px',
                      display: 'grid',
                      gridTemplateColumns:
                        activeCategorie === 'eap' || activeCategorie === 'laic'
                          ? '1fr 1fr 1fr'
                          : '1fr 1fr',
                      gap: 10,
                    }}
                  >
                    {filteredMembers.map((m) => (
                      <PersonCard key={m.id} member={m} />
                    ))}
                  </div>
                </>
              ) : (
                <p
                  style={{
                    textAlign: 'center',
                    padding: '40px 16px',
                    fontSize: 13.5,
                    color: 'var(--c-text-muted)',
                  }}
                >
                  Aucun membre dans cette catégorie.
                </p>
              )}
            </>
          )}
        </div>

        {/* Hidden visually but readable by screen readers — list of all paroisses
          for crawler & a11y context. `aria-hidden` ENLEVÉ : combiné avec
          `sr-only` il cachait le texte à TOUT LE MONDE (anti-pattern). */}
        <div className="sr-only">
          Liste des paroisses de l&apos;ensemble : {paroisses.map((p) => p.nom).join(', ')}.
        </div>
      </div>
    </div>
  )
}
