import type { Metadata } from 'next'

import { ArrRight, I, SectionHead } from '../../../components/design-system/primitives'
import { EngagementHero } from '../../../components/cluster-engagement/engagement-hero'
import { JsonLd } from '../../../components/seo/json-ld'
import { getPayload } from '../../../lib/payload/getPayloadHMR'
import { getSetting } from '../../../lib/payload/getSettings'
import { buildPageMetadata } from '../../../lib/seo/build-page-metadata'
import { buildBreadcrumb, buildOrganization } from '../../../lib/seo/schema'
import { getEnv } from '../../../lib/env'
import { logger } from '../../../lib/logger'

export const dynamic = 'force-dynamic'

export const revalidate = 3600

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: 'Faire un don · Denier, quête, missions · Nîmes Sud-Ouest',
    description:
      "Faire un don au denier, soutenir une mission paroissiale ou une famille en difficulté : 6 façons de soutenir l'Église catholique du Nîmes Sud-Ouest. Don déductible des impôts.",
    canonical: '/dons',
    type: 'website',
  })
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface DonType {
  slug: string
  titre: string
  description: string
  ic: keyof typeof I
  col: string
  deduc?: boolean
}

const DON_TYPES: DonType[] = [
  {
    slug: 'denier',
    titre: "Denier de l'Église",
    description: 'Soutien régulier des prêtres et de la mission diocésaine.',
    ic: 'heart',
    col: 'var(--c-rouge)',
    deduc: true,
  },
  {
    slug: 'quete',
    titre: 'Quête en ligne',
    description: "Pour les paroisses, en remplacement de l'enveloppe.",
    ic: 'candle',
    col: 'var(--c-or)',
  },
  {
    slug: 'mission',
    titre: 'Mission paroissiale',
    description: 'Projets concrets : rénovation, jeunesse, solidarité.',
    ic: 'handHeart',
    col: 'var(--c-secondary)',
    deduc: true,
  },
  {
    slug: 'urgence',
    titre: 'Urgence caritative',
    description: "Secours d'urgence pour les plus fragiles.",
    ic: 'warning',
    col: 'var(--c-urgent)',
    deduc: true,
  },
  {
    slug: 'pretres',
    titre: 'Soutien aux prêtres',
    description: 'Pour la formation et la vie des prêtres.',
    ic: 'cross',
    col: 'var(--c-violet)',
  },
  {
    slug: 'legs',
    titre: 'Legs & donations',
    description: "Inscrire l'Église dans son testament.",
    ic: 'book',
    col: 'var(--c-bleu)',
    deduc: true,
  },
]

// ─── Sub-components (server, no 'use client') ────────────────────────────────

function DonCard({ don, url }: { don: DonType; url: string }) {
  const href = `${url}?utm_source=app&utm_campaign=${don.slug}`
  const Ic = I[don.ic]
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Faire un don · ${don.titre}`}
      style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
    >
      <div
        className="card"
        style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 150 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 'var(--r-2)',
              background: `color-mix(in srgb, ${don.col} 14%, transparent)`,
              color: don.col,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ic size={20} />
          </div>
          {don.deduc === false ? (
            <span
              className="badge"
              style={{ background: 'var(--c-neutral-100)', color: 'var(--c-text-muted)' }}
            >
              Non déductible
            </span>
          ) : null}
        </div>
        <div>
          <div
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 15.5,
              fontWeight: 500,
              lineHeight: 1.25,
            }}
          >
            {don.titre}
          </div>
          <div
            style={{
              fontSize: 11.5,
              color: 'var(--c-text-muted)',
              marginTop: 4,
              lineHeight: 1.4,
            }}
          >
            {don.description}
          </div>
        </div>
        <div
          style={{
            marginTop: 'auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 12,
            color: don.col,
            fontWeight: 600,
          }}
        >
          Faire un don <ArrRight size={14} />
        </div>
      </div>
    </a>
  )
}

interface MissionCardProps {
  titre: string
  paroisseNom: string
  paroisseCouleur: string
  collecteEuros: number
  objectifEuros: number
}

function MissionProgressCard({
  titre,
  paroisseNom,
  paroisseCouleur,
  collecteEuros,
  objectifEuros,
}: MissionCardProps) {
  const pct = Math.min(100, Math.round((collecteEuros / objectifEuros) * 100))
  return (
    <div className="card" style={{ padding: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <span className="dot" style={{ background: paroisseCouleur }} aria-hidden="true" />
        <span style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}>{paroisseNom}</span>
      </div>
      <div style={{ fontFamily: 'var(--ff-display)', fontSize: 16, fontWeight: 500 }}>{titre}</div>
      <div
        style={{
          marginTop: 10,
          position: 'relative',
          height: 6,
          borderRadius: 3,
          background: 'var(--c-neutral-200)',
        }}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${pct} % collectés`}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            height: '100%',
            width: `${pct}%`,
            borderRadius: 3,
            background: 'var(--c-secondary)',
          }}
        />
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: 8,
          fontSize: 12,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <span style={{ fontWeight: 600 }}>{collecteEuros.toLocaleString('fr-FR')} € collectés</span>
        <span style={{ color: 'var(--c-text-muted)' }}>
          sur {objectifEuros.toLocaleString('fr-FR')} €
        </span>
      </div>
    </div>
  )
}

interface CampagneCacheCardProps {
  titre: string
  resume: string
  urlOfficielle: string
  isStale: boolean
  lastFetchedAt: string
}

function formatStaleDate(iso: string): string {
  if (!iso) return ''
  try {
    return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit' }).format(
      new Date(iso),
    )
  } catch {
    return ''
  }
}

function CampagneCacheCard({
  titre,
  resume,
  urlOfficielle,
  isStale,
  lastFetchedAt,
}: CampagneCacheCardProps) {
  return (
    <a
      href={urlOfficielle}
      target="_blank"
      rel="noopener noreferrer"
      style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
      aria-label={`Campagne diocésaine · ${titre}`}
    >
      <div
        className="card"
        style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6 }}
      >
        <div
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
        >
          <div
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 15.5,
              fontWeight: 500,
              lineHeight: 1.25,
            }}
          >
            {titre}
          </div>
          {isStale ? (
            <span
              className="badge"
              style={{ background: 'var(--c-or-soft)', color: 'var(--c-or)', whiteSpace: 'nowrap' }}
              title="Source momentanément indisponible · données du dernier import"
            >
              Données du {formatStaleDate(lastFetchedAt)}
            </span>
          ) : null}
        </div>
        <div style={{ fontSize: 12.5, color: 'var(--c-text-muted)', lineHeight: 1.4 }}>
          {resume}
        </div>
        <div
          style={{
            marginTop: 4,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            fontSize: 12,
            color: 'var(--c-secondary)',
            fontWeight: 600,
          }}
        >
          En savoir plus <ArrRight size={14} />
        </div>
      </div>
    </a>
  )
}

// ─── Paroisse color map ───────────────────────────────────────────────────────

const PAROISSE_COLORS: Record<string, string> = {
  bethleem: 'var(--p-bethleem)',
  'notre-dame-des-enfants': 'var(--p-nde)',
  caissargues: 'var(--p-caissargues)',
  'saint-pierre': 'var(--p-stpierre)',
  'saint-cesaire': 'var(--p-stcesaire)',
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function DonsPage() {
  const startMs = Date.now()
  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')

  logger.debug({ durationMs: Date.now() - startMs }, 'dons.page_view')

  // Fetch settings for external URL
  const settings = await getSetting()
  const externalUrl =
    settings.dioceseDonationsUrl?.replace(/\/$/, '') ?? 'https://donnons-gard-catholique.fr'

  // Fetch missions en cours with financial data
  const payload = await getPayload()
  const missionsResult = await payload.find({
    collection: 'missions',
    depth: 1,
    limit: 5,
    sort: '-createdAt',
    where: {
      and: [{ statut: { equals: 'ouverte' } }, { objectifEuros: { greater_than: 0 } }],
    },
  })

  const missions = missionsResult.docs
    .filter((m) => (m.objectifEuros ?? 0) > 0)
    .map((m) => {
      const paroisse =
        typeof m.paroisse === 'object' ? (m.paroisse as { nom?: string; slug?: string }) : null
      const paroisseSlug = paroisse?.slug ?? ''
      return {
        id: String(m.id),
        titre: m.titre,
        paroisseNom: paroisse?.nom ?? '',
        paroisseCouleur: PAROISSE_COLORS[paroisseSlug] ?? 'var(--c-secondary)',
        collecteEuros: m.collecteEuros ?? 0,
        objectifEuros: m.objectifEuros ?? 1,
      }
    })

  // Fetch cache campagnes diocésaines (graceful fallback if source down > 24h)
  const STALE_MS = 24 * 60 * 60 * 1000
  let campagnesCache: {
    id: string
    titre: string
    resume: string
    urlOfficielle: string
    imageUrl: string | null
    isStale: boolean
    lastFetchedAt: string
  }[] = []
  try {
    const cacheResult = await payload.find({
      collection: 'campagnes-donations-cache',
      depth: 0,
      limit: 5,
      sort: ['-priorite', '-lastFetchedAt'],
      where: { statut: { equals: 'active' } },
    })
    const now = Date.now()
    campagnesCache = cacheResult.docs.map((d) => {
      const lastFetched = (d as { lastFetchedAt?: string }).lastFetchedAt ?? ''
      const ts = lastFetched ? new Date(lastFetched).getTime() : 0
      return {
        id: String(d.id),
        titre: (d as { titre: string }).titre,
        resume: (d as { resume: string }).resume,
        urlOfficielle: (d as { urlOfficielle: string }).urlOfficielle,
        imageUrl: (d as { imageUrl?: string | null }).imageUrl ?? null,
        isStale: ts > 0 && now - ts > STALE_MS,
        lastFetchedAt: lastFetched,
      }
    })
  } catch (err) {
    logger.warn({ err }, 'dons.campagnes_cache_fetch_failed')
  }

  // JSON-LD
  const breadcrumbSchema = buildBreadcrumb([
    { name: 'Accueil', item: siteUrl },
    { name: 'Faire un don', item: `${siteUrl}/dons` },
  ])
  const orgSchema = buildOrganization({
    name: 'Diocèse de Nîmes — Nîmes Sud-Ouest',
    url: siteUrl,
  })
  const donateActionSchema = {
    '@context': 'https://schema.org',
    '@type': 'DonateAction',
    name: 'Faire un don au denier',
    url: externalUrl,
    actionOption: {
      '@type': 'Organization',
      name: 'Diocèse de Nîmes',
      url: externalUrl,
    },
  }
  const jsonLd = [breadcrumbSchema, orgSchema, donateActionSchema]

  return (
    <main style={{ paddingBottom: 90 }}>
      <h1 className="sr-only">Faire un don</h1>
      <JsonLd data={jsonLd} />

      <EngagementHero
        illustration="oliviersVanGogh"
        eyebrow="Soutenir l'Église"
        title="Faire vivre nos paroisses"
        subtitle="Chaque don, petit ou grand, fait grandir les cinq paroisses du Sud-Ouest nîmois."
      />

      {/* Section — Comment soutenir */}
      <SectionHead>Comment soutenir</SectionHead>
      <p
        style={{
          padding: '0 16px 10px',
          margin: 0,
          fontSize: 13,
          color: 'var(--c-text-muted)',
        }}
      >
        Vos dons sont déductibles des impôts à 66 %, sauf mention contraire.
      </p>
      <div
        style={{
          padding: '0 16px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 10,
        }}
      >
        {DON_TYPES.map((don) => (
          <DonCard key={don.slug} don={don} url={externalUrl} />
        ))}
      </div>

      {/* Section — Missions en cours (masquée quand vide) */}
      {missions.length > 0 ? (
        <>
          <SectionHead>Missions en cours</SectionHead>
          <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {missions.map((m) => (
              <MissionProgressCard
                key={m.id}
                titre={m.titre}
                paroisseNom={m.paroisseNom}
                paroisseCouleur={m.paroisseCouleur}
                collecteEuros={m.collecteEuros}
                objectifEuros={m.objectifEuros}
              />
            ))}
          </div>
        </>
      ) : null}

      {/* Section — Campagnes diocésaines (cache fallback) */}
      {campagnesCache.length > 0 ? (
        <>
          <SectionHead>Campagnes diocésaines en cours</SectionHead>
          <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {campagnesCache.map((c) => (
              <CampagneCacheCard
                key={c.id}
                titre={c.titre}
                resume={c.resume}
                urlOfficielle={c.urlOfficielle}
                isStale={c.isStale}
                lastFetchedAt={c.lastFetchedAt}
              />
            ))}
          </div>
        </>
      ) : null}

      {/* Footnote */}
      <div style={{ padding: '16px 16px 24px' }}>
        <p
          style={{
            fontSize: 11,
            color: 'var(--c-text-faint)',
            textAlign: 'center',
            lineHeight: 1.5,
            margin: 0,
          }}
        >
          Paiement sécurisé via{' '}
          <span style={{ fontFamily: 'var(--ff-mono)' }}>donnons-gard-catholique.fr</span>
          <br />
          Aucun tracking individuel. Reçu fiscal envoyé sous 48 h.
        </p>
      </div>
    </main>
  )
}
