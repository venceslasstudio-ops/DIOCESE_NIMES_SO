import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { DemarcheIcon } from '@/components/demarches/demarche-icon'
import { DemarcheTimeline } from '@/components/demarches/demarche-timeline'
import { JsonLd } from '@/components/seo/json-ld'

import { DEMARCHES } from '@/lib/demarches/catalog'
import { getDemarcheForParoisse } from '@/lib/demarches/get-contact-for-paroisse'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { getAllParoisses } from '@/lib/payload/getParoisses'
import { getSetting } from '@/lib/payload/getSettings'
import { buildPageMetadata } from '@/lib/seo/build-page-metadata'
import { buildArticle, buildBreadcrumb, buildFaqPage } from '@/lib/seo/schema'

export const dynamic = 'force-dynamic'

export const revalidate = 86400

const PAROISSE_SLUGS = new Set([
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
])

// Couleurs par slug de démarche (identiques au hub)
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

interface DemarcheDetailPageProps {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ paroisse?: string }>
}

export function generateStaticParams(): Promise<{ slug: string }[]> {
  return Promise.resolve(DEMARCHES.map((d) => ({ slug: d.slug })))
}

export async function generateMetadata({ params }: DemarcheDetailPageProps): Promise<Metadata> {
  const { slug } = await params
  const demarche = DEMARCHES.find((d) => d.slug === slug)
  if (!demarche) {
    return buildPageMetadata({
      title: 'Démarche non trouvée',
      description: "Cette démarche n'existe pas.",
      canonical: '/demarches',
    })
  }

  return buildPageMetadata({
    title: `${demarche.titre} — Démarches catholiques`,
    description: `${demarche.sousTitre}. ${demarche.resume.slice(0, 100)}...`,
    canonical: `/demarches/${slug}`,
    type: 'article',
  })
}

export default async function DemarcheDetailPage({
  params,
  searchParams,
}: DemarcheDetailPageProps) {
  const startMs = Date.now()
  const { slug } = await params
  const { paroisse } = await searchParams

  const demarcheBase = DEMARCHES.find((d) => d.slug === slug)
  if (!demarcheBase) notFound()

  const safeParoisseSlug = paroisse && PAROISSE_SLUGS.has(paroisse) ? paroisse : null

  const [settings, allParoisses] = await Promise.all([
    getSetting().catch(() => null),
    getAllParoisses().catch(() => [] as Awaited<ReturnType<typeof getAllParoisses>>),
  ])

  const selectedParoisse = safeParoisseSlug
    ? (allParoisses.find((p) => p.slug === safeParoisseSlug) ?? null)
    : null

  const demarche = getDemarcheForParoisse(demarcheBase, safeParoisseSlug)

  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')

  logger.debug(
    { slug, paroisseSlug: safeParoisseSlug, durationMs: Date.now() - startMs },
    'demarches.detail_view',
  )

  const colors = DEMARCHE_COLORS[demarche.slug] ?? DEFAULT_COLOR

  // Contact info
  const contactEmail = selectedParoisse?.email ?? null
  const contactTel = selectedParoisse?.telephone ?? null
  const paroisseNom = selectedParoisse?.nom ?? 'la paroisse'
  const mailtoHref = contactEmail
    ? `mailto:${contactEmail}?subject=${encodeURIComponent(`Demande : ${demarche.titre}`)}`
    : 'mailto:'
  const telHref = contactTel
    ? `tel:${contactTel.replace(/\s/g, '')}`
    : safeParoisseSlug === 'obseques' && settings?.urgencyPhone
      ? `tel:${settings.urgencyPhone.replace(/\s/g, '')}`
      : 'tel:'

  // Urgence obsèques : phone spécial
  const isObseques = demarche.slug === 'obseques'
  const urgencePhone = settings?.urgencyPhone ?? '06 08 93 81 07'
  const urgenceTelHref = `tel:${urgencePhone.replace(/\s/g, '')}`

  // JSON-LD
  const breadcrumbSchema = buildBreadcrumb([
    { name: 'Accueil', item: siteUrl },
    { name: 'Démarches catholiques', item: `${siteUrl}/demarches` },
    { name: demarche.titre, item: `${siteUrl}/demarches/${slug}` },
  ])

  const articleSchema = buildArticle({
    headline: demarche.titre,
    description: demarche.resume,
    datePublished: '2026-05-07',
    mainEntityOfPage: `${siteUrl}/demarches/${slug}`,
  })

  const faqSchema = buildFaqPage(
    demarche.schemaFaq.map((f) => ({ question: f.question, answer: f.reponse })),
  )

  const jsonLd = [breadcrumbSchema, articleSchema, faqSchema]

  return (
    <div style={{ paddingBottom: 90 }}>
      <JsonLd data={jsonLd} />

      {/* AppBar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '8px 12px 12px',
          minHeight: 52,
        }}
      >
        <Link
          href="/demarches"
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            border: 'none',
            background: 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--c-text)',
            textDecoration: 'none',
            flexShrink: 0,
          }}
          aria-label="Retour aux démarches"
        >
          <svg
            width={22}
            height={22}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m15 6-6 6 6 6" />
          </svg>
        </Link>
        <div style={{ flex: 1 }} />
        {/* Share button — client-side if needed; inert for now */}
        <button
          type="button"
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            border: 'none',
            background: 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'var(--c-text-secondary)',
          }}
          aria-label="Partager cette démarche"
        >
          <svg
            width={20}
            height={20}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="6" r="3" />
            <circle cx="18" cy="18" r="3" />
            <path d="m9 11 6-3.5M9 13l6 3.5" />
          </svg>
        </button>
      </div>

      {/* Breadcrumb */}
      <nav
        aria-label="Fil d'ariane"
        style={{ padding: '0 20px 8px', fontSize: 12, color: 'var(--c-text-muted)' }}
      >
        <ol
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 6,
            listStyle: 'none',
            margin: 0,
            padding: 0,
          }}
        >
          <li>
            <Link href="/" style={{ color: 'inherit', textDecoration: 'none' }}>
              Accueil
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/demarches" style={{ color: 'inherit', textDecoration: 'none' }}>
              Démarches
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" style={{ color: 'var(--c-text)' }}>
            {demarche.titre}
          </li>
        </ol>
      </nav>

      {/* Content */}
      <div style={{ padding: '0 20px 90px' }}>
        {/* Icon cell */}
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 'var(--r-3)',
            background: colors.bg,
            color: colors.fg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          aria-hidden="true"
        >
          <DemarcheIcon name={demarche.icone} />
        </div>

        {/* Title */}
        <h1
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 28,
            fontWeight: 600,
            lineHeight: 1.1,
            letterSpacing: '-0.02em',
            color: 'var(--c-text)',
            margin: 0,
            marginTop: 12,
          }}
        >
          {demarche.titre}
        </h1>

        {/* Subtitle */}
        <p style={{ fontSize: 14, color: 'var(--c-text-muted)', marginTop: 6, lineHeight: 1.5 }}>
          {demarche.sousTitre}
        </p>

        {/* Délai + Offrande row */}
        <div
          style={{
            display: 'flex',
            gap: 12,
            marginTop: 16,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div className="micro">Délai typique</div>
            <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2, color: 'var(--c-text)' }}>
              {demarche.delaiTypique}
            </div>
          </div>
          {demarche.coutIndicatif ? (
            <div>
              <div className="micro">Offrande</div>
              <div
                style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2, color: 'var(--c-text)' }}
              >
                {demarche.coutIndicatif}
              </div>
            </div>
          ) : null}
        </div>

        {/* Urgence obsèques banner */}
        {isObseques ? (
          <div
            role="alert"
            style={{
              marginTop: 20,
              padding: '14px 16px',
              borderRadius: 'var(--r-3)',
              background: 'var(--c-rouge-soft)',
              border: '1px solid color-mix(in srgb, var(--c-urgent) 20%, transparent)',
            }}
          >
            <div
              className="micro"
              style={{ color: 'var(--c-urgent)', display: 'block', marginBottom: 6 }}
            >
              En cas de décès
            </div>
            <p
              style={{
                fontSize: 13.5,
                color: 'var(--c-text-secondary)',
                margin: 0,
                lineHeight: 1.5,
              }}
            >
              Un prêtre est joignable à tout moment. N&apos;hésitez pas à appeler, même la nuit.
            </p>
            <a
              href={urgenceTelHref}
              style={{
                marginTop: 12,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: 'var(--c-urgent)',
                color: '#fff',
                padding: '12px 20px',
                borderRadius: 'var(--r-pill)',
                fontSize: 16,
                fontWeight: 600,
                letterSpacing: 0.3,
                textDecoration: 'none',
                fontFamily: 'var(--ff-mono)',
              }}
            >
              <svg
                width={18}
                height={18}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 17v3a2 2 0 0 1-2.2 2 19 19 0 0 1-8.3-3 19 19 0 0 1-6-6A19 19 0 0 1 1.5 4.8 2 2 0 0 1 3.5 2.5h3a2 2 0 0 1 2 1.7 13 13 0 0 0 .7 2.8 2 2 0 0 1-.5 2.1L7.4 10.4a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7A2 2 0 0 1 21 17z" />
              </svg>
              {urgencePhone}
            </a>
          </div>
        ) : null}

        {/* Étapes */}
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            padding: '20px 0 8px',
          }}
        >
          <div className="micro" style={{ color: 'var(--c-text-muted)' }}>
            Les étapes
          </div>
        </div>

        <DemarcheTimeline parcours={demarche.parcours} />

        {/* Documents à préparer */}
        {demarche.documentsRequis.length > 0 ? (
          <>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                padding: '24px 0 8px',
              }}
            >
              <div className="micro" style={{ color: 'var(--c-text-muted)' }}>
                Documents à préparer
              </div>
            </div>

            <div style={{ padding: 0, overflow: 'hidden', marginLeft: -4, marginRight: -4 }}>
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {demarche.documentsRequis.map((doc, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '12px 14px',
                      borderBottom:
                        i < demarche.documentsRequis.length - 1
                          ? '0.5px solid var(--c-divider)'
                          : 'none',
                    }}
                  >
                    <svg
                      width={16}
                      height={16}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="var(--c-secondary)"
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      style={{ flexShrink: 0 }}
                    >
                      <path d="M5 12.5 9.5 17 19 7" />
                    </svg>
                    <span style={{ fontSize: 13.5, color: 'var(--c-text)' }}>{doc}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : null}

        {/* Contacter la paroisse */}
        <div
          className="card"
          style={{
            padding: 14,
            background: colors.bg,
            border: 'none',
            marginTop: 20,
          }}
        >
          <h2
            className="micro"
            style={{ color: colors.fg, margin: 0, fontSize: 'inherit', fontWeight: 'inherit' }}
          >
            Prendre contact · {paroisseNom}
          </h2>
          <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
            {/* Email button — primary */}
            {isObseques ? (
              <a
                href={urgenceTelHref}
                style={{
                  flex: 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  background: colors.fg,
                  color: '#fff',
                  padding: '12px 16px',
                  borderRadius: 'var(--r-pill)',
                  fontSize: 14,
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
                aria-label={`Appeler la veille obsèques : ${urgencePhone}`}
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
                  <path d="M21 17v3a2 2 0 0 1-2.2 2 19 19 0 0 1-8.3-3 19 19 0 0 1-6-6A19 19 0 0 1 1.5 4.8 2 2 0 0 1 3.5 2.5h3a2 2 0 0 1 2 1.7 13 13 0 0 0 .7 2.8 2 2 0 0 1-.5 2.1L7.4 10.4a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7A2 2 0 0 1 21 17z" />
                </svg>
                Veille 24h/24
              </a>
            ) : (
              <a
                href={mailtoHref}
                style={{
                  flex: 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  background: colors.fg,
                  color: '#fff',
                  padding: '12px 16px',
                  borderRadius: 'var(--r-pill)',
                  fontSize: 14,
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
                aria-label="Envoyer un email à la paroisse"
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
                Email
              </a>
            )}

            {/* Tel button — secondary */}
            <a
              href={contactTel ? telHref : urgenceTelHref}
              style={{
                flex: 1,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                background: 'var(--c-surface)',
                color: colors.fg,
                padding: '12px 16px',
                borderRadius: 'var(--r-pill)',
                fontSize: 14,
                fontWeight: 600,
                textDecoration: 'none',
                border: `1px solid ${colors.fg}`,
              }}
              aria-label={`Appeler la paroisse par téléphone`}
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
                <path d="M21 17v3a2 2 0 0 1-2.2 2 19 19 0 0 1-8.3-3 19 19 0 0 1-6-6A19 19 0 0 1 1.5 4.8 2 2 0 0 1 3.5 2.5h3a2 2 0 0 1 2 1.7 13 13 0 0 0 .7 2.8 2 2 0 0 1-.5 2.1L7.4 10.4a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7A2 2 0 0 1 21 17z" />
              </svg>
              Téléphone
            </a>
          </div>
        </div>

        {/* Liens complémentaires */}
        {demarche.liensComplementaires.length > 0 ? (
          <div style={{ marginTop: 20 }}>
            <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 8 }}>
              Aller plus loin
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {demarche.liensComplementaires.map((lien, i) => (
                <Link
                  key={i}
                  href={lien.url}
                  style={{
                    fontSize: 13.5,
                    color: 'var(--c-secondary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    textDecoration: 'underline',
                    textUnderlineOffset: 3,
                  }}
                  {...(lien.isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                >
                  {lien.label}
                  {lien.isExternal ? (
                    <span aria-hidden="true" style={{ fontSize: 11 }}>
                      ↗
                    </span>
                  ) : null}
                </Link>
              ))}
            </div>
          </div>
        ) : null}

        {/* FAQ */}
        {demarche.schemaFaq.length > 0 ? (
          <div style={{ marginTop: 24 }}>
            <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 12 }}>
              Questions fréquentes
            </div>
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {demarche.schemaFaq.map((faq, i) => (
                <details
                  key={i}
                  style={{
                    borderBottom:
                      i < demarche.schemaFaq.length - 1 ? '0.5px solid var(--c-divider)' : 'none',
                  }}
                >
                  <summary
                    style={{
                      padding: '12px 14px',
                      fontSize: 13.5,
                      fontWeight: 500,
                      color: 'var(--c-text)',
                      cursor: 'pointer',
                      listStyle: 'none',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    {faq.question}
                    <svg
                      width={14}
                      height={14}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="var(--c-text-faint)"
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      style={{ flexShrink: 0 }}
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </summary>
                  <div
                    style={{
                      padding: '0 14px 12px',
                      fontSize: 13,
                      color: 'var(--c-text-muted)',
                      lineHeight: 1.55,
                    }}
                  >
                    {faq.reponse}
                  </div>
                </details>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
