import type { Metadata } from 'next'
import Link from 'next/link'
import { EngagementHero } from '@/components/cluster-engagement/engagement-hero'

import { HubPlausibleTracker } from '@/components/demarches/hub-plausible-tracker'
import { TrackedDemarcheCard } from '@/components/demarches/tracked-demarche-card'
import { JsonLd } from '@/components/seo/json-ld'

import { DEMARCHES } from '@/lib/demarches/catalog'
import { getDemarcheForParoisse } from '@/lib/demarches/get-contact-for-paroisse'
import type { Demarche } from '@/lib/demarches/schema'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { getAllParoisses } from '@/lib/payload/getParoisses'
import { getSetting } from '@/lib/payload/getSettings'
import { buildPageMetadata } from '@/lib/seo/build-page-metadata'
import { buildBreadcrumb, buildFaqPage } from '@/lib/seo/schema'
import { TrackedFaqAccordion } from '@/components/demarches/tracked-faq-accordion'

export const dynamic = 'force-dynamic'

export const revalidate = 86400

const PAROISSE_SLUGS = new Set([
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
])

// Couleur par slug de démarche — calqué sur le canvas (screens-5.tsx)
const DEMARCHE_COLORS: Record<string, { bg: string; fg: string }> = {
  bapteme: { bg: 'var(--c-bleu-soft)', fg: 'var(--c-bleu)' },
  'premiere-communion': { bg: 'var(--c-or-soft)', fg: 'var(--c-or)' },
  'profession-de-foi': { bg: 'var(--c-rouge-soft)', fg: 'var(--c-rouge)' },
  confirmation: { bg: 'var(--c-rouge-soft)', fg: 'var(--c-rouge)' },
  mariage: { bg: 'var(--c-rose-soft)', fg: 'var(--c-rouge)' },
  confession: { bg: 'var(--c-violet-soft)', fg: 'var(--c-violet)' },
  'premiere-fois': { bg: '#E8F1E5', fg: 'var(--c-secondary)' },
  obseques: { bg: 'var(--c-rouge-soft)', fg: 'var(--c-urgent)' },
}

const DEFAULT_COLOR = { bg: 'var(--c-neutral-100)', fg: 'var(--c-secondary)' }

// Sections selon le canvas
const SECTIONS = [
  {
    id: 'sacrements',
    label: 'Sacrements',
    slugs: ['bapteme', 'premiere-communion', 'confirmation', 'mariage', 'confession'],
  },
  {
    id: 'accueil',
    label: 'Accueil',
    slugs: ['premiere-fois'],
  },
  {
    id: 'situations',
    label: 'Situations particulières',
    slugs: ['obseques'],
  },
] as const

const HUB_FAQ = [
  {
    question: 'Faut-il être baptisé pour entrer dans une église ?',
    reponse:
      'Non. Les églises sont ouvertes à tous, sans condition. Vous pouvez y entrer librement, par curiosité, pour vous poser, ou simplement pour découvrir.',
  },
  {
    question: 'Combien coûte un sacrement ?',
    reponse:
      "Rien de fixé. L'Église ne tarife pas les sacrements. Une offrande libre, à la mesure de vos moyens, est proposée pour participer aux frais.",
  },
  {
    question: "Suis-je obligé·e d'habiter dans la paroisse pour faire baptiser mon enfant ici ?",
    reponse:
      'Non. Une préférence est donnée à la paroisse de résidence, mais une autre paroisse peut accueillir votre demande, avec un simple accord entre paroisses.',
  },
  {
    question: "Que faire si je n'ai pas tous les papiers requis ?",
    reponse:
      "Contactez-nous avant tout. Nous vous aiderons à reconstituer ce qui peut l'être, et nous vous expliquerons ce qui est vraiment indispensable.",
  },
]

interface DemarchesPageProps {
  searchParams: Promise<{ paroisse?: string }>
}

export async function generateMetadata({ searchParams }: DemarchesPageProps): Promise<Metadata> {
  const { paroisse } = await searchParams
  const safeParoisse = paroisse && PAROISSE_SLUGS.has(paroisse) ? paroisse : null
  const canonical = '/demarches'
  return buildPageMetadata({
    title: 'Démarches catholiques — Baptême, mariage, obsèques',
    description:
      "Baptême, première communion, mariage, obsèques, confession, première fois à l'église : voici comment commencer une démarche dans nos 5 paroisses du Nîmes Sud-Ouest.",
    canonical: safeParoisse ? `${canonical}?paroisse=${safeParoisse}` : canonical,
    type: 'website',
  })
}

export default async function DemarchesHubPage({ searchParams }: DemarchesPageProps) {
  const startMs = Date.now()
  const { paroisse } = await searchParams
  const safeParoisseSlug = paroisse && PAROISSE_SLUGS.has(paroisse) ? paroisse : null

  const [, allParoisses] = await Promise.all([
    getSetting().catch(() => null),
    getAllParoisses().catch(() => [] as Awaited<ReturnType<typeof getAllParoisses>>),
  ])

  const selectedParoisse = safeParoisseSlug
    ? (allParoisses.find((p) => p.slug === safeParoisseSlug) ?? null)
    : null

  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')

  logger.debug(
    { paroisseSlug: safeParoisseSlug, durationMs: Date.now() - startMs },
    'demarches.page_view',
  )

  // Prépare le catalogue indexé
  const demarcheBySlug = new Map(DEMARCHES.map((d) => [d.slug, d]))

  // Resolve démarche avec overrides paroisse
  function resolve(slug: string): Demarche | undefined {
    const d = demarcheBySlug.get(slug)
    if (!d) return undefined
    return getDemarcheForParoisse(d, safeParoisseSlug)
  }

  // JSON-LD
  const allFaqItems = HUB_FAQ.map((it) => ({ question: it.question, answer: it.reponse }))

  const breadcrumbSchema = buildBreadcrumb([
    { name: 'Accueil', item: siteUrl },
    { name: 'Démarches catholiques', item: `${siteUrl}/demarches` },
  ])

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    numberOfItems: DEMARCHES.length,
    itemListElement: DEMARCHES.map((d, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: d.titre,
      url: `${siteUrl}/demarches/${d.slug}`,
    })),
  }

  const faqSchema = buildFaqPage(allFaqItems)
  const jsonLd = [breadcrumbSchema, itemListSchema, faqSchema]

  // Contact email paroisse sélectionnée pour le bouton "Écrire à la paroisse"
  const contactEmail = selectedParoisse?.email ?? null
  // Tester si c'est un email valide
  const isEmail = contactEmail?.includes('@') ?? false
  const mailtoHref = isEmail ? `mailto:${contactEmail}` : 'mailto:'

  // Paroisse selector display info
  const PAROISSE_COLOR_MAP: Record<string, string> = {
    bethleem: 'var(--p-bethleem)',
    'notre-dame-des-enfants': 'var(--p-nde)',
    caissargues: 'var(--p-caissargues)',
    'saint-pierre': 'var(--p-stpierre)',
    'saint-cesaire': 'var(--p-stcesaire)',
  }
  const paroisseColor =
    safeParoisseSlug !== null
      ? (PAROISSE_COLOR_MAP[safeParoisseSlug] ?? 'var(--c-secondary)')
      : 'var(--c-secondary)'

  return (
    <div style={{ paddingBottom: 90 }}>
      <HubPlausibleTracker paroisseSlug={safeParoisseSlug} />
      <JsonLd data={jsonLd} />

      <EngagementHero
        illustration="vitrail"
        eyebrow="Vivre les sacrements"
        title="Démarches"
        subtitle="Baptême, mariage, obsèques, première fois à l'église. Voici comment vous orienter."
      />

      {/* En cas de décès — épinglé avant les sacrements (parcours deuil) */}
      <div style={{ padding: '14px 16px 0' }}>
        <Link
          href="/veille-obseques"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '14px 16px',
            borderRadius: 'var(--r-4)',
            background: 'var(--c-surface)',
            border: '1px solid var(--c-border)',
            boxShadow: 'var(--sh-1)',
            textDecoration: 'none',
            color: 'inherit',
          }}
        >
          <div>
            <div style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--c-text)' }}>
              En cas de décès
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--c-text-secondary)', marginTop: 2 }}>
              Un prêtre vous répond 24 h/24 · 06 08 93 81 07
            </div>
          </div>
          <span aria-hidden="true" style={{ color: 'var(--c-urgent-text)', fontWeight: 700 }}>
            →
          </span>
        </Link>
      </div>

      {/* Parish selector */}
      <div style={{ padding: '14px 20px 0' }}>
        {/* Parish selector pill */}
        <Link
          href={safeParoisseSlug ? '/demarches' : '#'}
          scroll={false}
          style={{
            marginTop: 14,
            padding: '10px 12px',
            borderRadius: 'var(--r-3)',
            background: 'var(--c-neutral-100)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            textDecoration: 'none',
            color: 'inherit',
          }}
          aria-label={
            selectedParoisse
              ? `Paroisse sélectionnée : ${selectedParoisse.nom}. Cliquer pour tout afficher.`
              : 'Choisir une paroisse'
          }
        >
          <span style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>
            Pour quelle paroisse&nbsp;?
          </span>
          <span style={{ flex: 1 }} />
          <span
            style={{
              display: 'inline-block',
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: paroisseColor,
              flexShrink: 0,
            }}
          />
          <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--c-text)' }}>
            {selectedParoisse?.nom ?? 'Toutes'}
          </span>
          <svg
            width={14}
            height={14}
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--c-text-muted)"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </Link>

        {/* Parish sub-selector when no paroisse selected */}
        {selectedParoisse === null ? (
          <div
            className="scroll-fade-x"
            style={{
              marginTop: 8,
              display: 'flex',
              gap: 6,
              overflowX: 'auto',
              scrollbarWidth: 'none',
              paddingBottom: 2,
            }}
          >
            {allParoisses.map((p) => {
              const pColorMap: Record<string, string> = {
                bethleem: 'var(--p-bethleem)',
                'notre-dame-des-enfants': 'var(--p-nde)',
                caissargues: 'var(--p-caissargues)',
                'saint-pierre': 'var(--p-stpierre)',
                'saint-cesaire': 'var(--p-stcesaire)',
              }
              const pColor = pColorMap[p.slug] ?? 'var(--c-secondary)'
              return (
                <Link
                  key={p.slug}
                  href={`/demarches?paroisse=${encodeURIComponent(p.slug)}`}
                  className="pill"
                  style={{ whiteSpace: 'nowrap', textDecoration: 'none' }}
                >
                  <span
                    style={{
                      display: 'inline-block',
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: pColor,
                      flexShrink: 0,
                    }}
                  />
                  {p.nom}
                </Link>
              )
            })}
          </div>
        ) : null}
      </div>

      {/* Sections — each section header is a Playfair h2 (no eyebrow stack) */}
      {SECTIONS.map((section) => {
        const items = section.slugs
          .map((slug) => resolve(slug))
          .filter((d): d is Demarche => Boolean(d))
        if (items.length === 0) return null

        return (
          <section key={section.id} aria-labelledby={`section-${section.id}`}>
            <div
              style={{
                padding: '28px 16px 10px',
              }}
            >
              <h2
                id={`section-${section.id}`}
                style={{
                  fontFamily: 'var(--ff-display)',
                  fontSize: 22,
                  fontWeight: 500,
                  letterSpacing: '-0.015em',
                  color: section.id === 'situations' ? 'var(--c-urgent)' : 'var(--c-text)',
                  margin: 0,
                }}
              >
                {section.label}
              </h2>
            </div>

            <div
              style={{
                padding: section.id === 'situations' ? '0 16px 24px' : '0 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              {items.map((d) => {
                const colors = DEMARCHE_COLORS[d.slug] ?? DEFAULT_COLOR
                return (
                  <TrackedDemarcheCard
                    key={d.slug}
                    demarche={d}
                    bgColor={colors.bg}
                    fgColor={colors.fg}
                    paroisseSlug={safeParoisseSlug}
                  />
                )
              })}
            </div>
          </section>
        )
      })}

      {/* FAQ visible — HUB_FAQ n'existait qu'en JSON-LD (invisible). On la
          rend ici en accordéon pour répondre aux questions fréquentes sans
          quitter la page (audit A4). */}
      {allFaqItems.length > 0 ? (
        <div style={{ padding: '12px 16px 8px' }}>
          <h2
            id="faq-demarches"
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 22,
              fontWeight: 500,
              letterSpacing: '-0.015em',
              color: 'var(--c-text)',
              margin: '16px 0 10px',
            }}
          >
            Questions fréquentes
          </h2>
          <TrackedFaqAccordion
            items={HUB_FAQ.map((it) => ({ question: it.question, reponse: it.reponse }))}
            headingId="faq-demarches"
          />
        </div>
      ) : null}

      {/* Card contact */}
      <div style={{ padding: '0 16px 24px' }}>
        <div
          className="card"
          style={{
            marginTop: 24,
            padding: 14,
            background: 'var(--c-neutral-100)',
            border: 'none',
            textAlign: 'center',
          }}
        >
          <svg
            width={20}
            height={20}
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--c-secondary)"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{ margin: '0 auto' }}
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v.5M12 11v6" />
          </svg>
          <div style={{ fontSize: 14, fontWeight: 600, marginTop: 6, color: 'var(--c-text)' }}>
            Vous ne trouvez pas votre démarche&nbsp;?
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--c-text-muted)', marginTop: 4 }}>
            Contactez directement la paroisse, on vous répond.
          </div>
          <a
            href={mailtoHref}
            className="btn btn-secondary"
            style={{
              marginTop: 12,
              padding: '8px 18px',
              minHeight: 0,
              fontSize: 13,
              background: 'var(--c-surface)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              borderRadius: 'var(--r-pill)',
              color: 'var(--c-secondary)',
              border: '1px solid var(--c-border-strong)',
              textDecoration: 'none',
              fontWeight: 600,
            }}
            aria-label="Écrire à la paroisse par email"
          >
            <svg
              width={14}
              height={14}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
            Écrire à la paroisse
          </a>
        </div>
      </div>
    </div>
  )
}
