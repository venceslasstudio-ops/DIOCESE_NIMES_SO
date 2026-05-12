import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { SiteFooter } from '@/components/footer/site-footer'
import { DemarcheCta } from '@/components/demarches/demarche-cta'
import { DemarcheHero } from '@/components/demarches/demarche-hero'
import { DemarcheTimeline } from '@/components/demarches/demarche-timeline'
import { ParishSelectorMini } from '@/components/demarches/parish-selector-mini'
import { RelatedDemarches } from '@/components/demarches/related-demarches'
import { UrgentBanner } from '@/components/demarches/urgent-banner'
import { JsonLd } from '@/components/seo/json-ld'
import { FaqAccordion } from '@/components/ui/faq-accordion'

import { DEMARCHES } from '@/lib/demarches/catalog'
import { getDemarcheForParoisse } from '@/lib/demarches/get-contact-for-paroisse'
import { getRelatedDemarches } from '@/lib/demarches/related-demarches'
import type { DemarcheAudience } from '@/lib/demarches/schema'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { getAllParoisses } from '@/lib/payload/getParoisses'
import { getSetting } from '@/lib/payload/getSettings'
import { buildPageMetadata } from '@/lib/seo/build-page-metadata'
import { buildArticle, buildBreadcrumb, buildFaqPage } from '@/lib/seo/schema'

export const revalidate = 86400

const PAROISSE_SLUGS = new Set([
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
])

const AUDIENCE_LABEL: Record<DemarcheAudience, string> = {
  enfant: 'Enfant',
  adolescent: 'Ado',
  adulte: 'Adulte',
  famille: 'Famille',
  endeuilles: 'Familles en deuil',
  curieux: 'Curieux',
  tous: 'Tous',
}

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

  const title = `${demarche.titre} — Démarches catholiques — Nîmes Sud-Ouest`
  const description = `${demarche.sousTitre}. ${demarche.resume.slice(0, 100)}...`

  return buildPageMetadata({
    title: title.slice(0, 60),
    description: description.slice(0, 160),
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
  if (!demarcheBase) {
    notFound()
  }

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

  const paroisseCtaInfo = selectedParoisse
    ? {
        nom: selectedParoisse.nom,
        telephone: selectedParoisse.telephone ?? null,
        email: selectedParoisse.email ?? null,
      }
    : null

  const paroisseOptions = allParoisses.map((p) => ({ slug: p.slug, nom: p.nom }))

  const related = getRelatedDemarches(slug)

  const breadcrumbSchema = buildBreadcrumb([
    { name: 'Accueil', item: siteUrl },
    { name: 'Démarches catholiques', item: `${siteUrl}/demarches` },
    { name: demarche.titre, item: `${siteUrl}/demarches/${slug}` },
  ])

  const articleSchema = buildArticle({
    headline: demarche.titre,
    description: demarche.resume,
    datePublished: '2026-05-07', // date de création du catalogue v1
    mainEntityOfPage: `${siteUrl}/demarches/${slug}`,
  })

  const faqSchema = buildFaqPage(
    demarche.schemaFaq.map((f) => ({ question: f.question, answer: f.reponse })),
  )

  const jsonLd = [breadcrumbSchema, articleSchema, faqSchema]

  const isObseques = demarche.slug === 'obseques'

  return (
    <main className="mx-auto max-w-3xl px-4 pb-16">
      <JsonLd data={jsonLd} />

      <article>
        {/* Breadcrumb visuel */}
        <nav aria-label="Fil d'ariane" className="pt-4">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-[var(--color-text-primary)]/60">
            <li>
              <Link
                href="/"
                className="underline-offset-4 hover:text-[var(--color-text-primary)] hover:underline"
              >
                Accueil
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href="/demarches"
                className="underline-offset-4 hover:text-[var(--color-text-primary)] hover:underline"
              >
                Démarches
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-[var(--color-text-primary)]" aria-current="page">
              {demarche.titre}
            </li>
          </ol>
        </nav>

        {/* Hero */}
        <div className="mt-4">
          <DemarcheHero demarche={demarche} />
        </div>

        {/* Urgence obsèques */}
        {isObseques ? <UrgentBanner slug={slug} tel={settings?.urgencyPhone ?? undefined} /> : null}

        {/* Sélecteur de paroisse */}
        <div className="mt-6">
          <ParishSelectorMini paroisses={paroisseOptions} selectedSlug={safeParoisseSlug} />
        </div>

        {/* Résumé */}
        <p className="mt-6 text-base leading-relaxed text-[var(--color-text-primary)]/90">
          {demarche.resume}
        </p>

        {/* Audience */}
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Public concerné">
          {demarche.audience.map((a) => (
            <li
              key={a}
              className="rounded-full bg-[var(--color-primary)]/10 px-3 py-1 text-xs font-medium text-[var(--color-text-primary)]/80"
            >
              {AUDIENCE_LABEL[a]}
            </li>
          ))}
        </ul>

        {/* Délai + Coût */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-lg border border-[var(--color-border)]/30 bg-[var(--color-surface)] p-4">
            <span aria-hidden="true" className="text-lg">
              🕐
            </span>
            <div>
              <p className="text-xs font-medium text-[var(--color-text-primary)]/60">
                Délai typique
              </p>
              <p className="text-sm font-medium text-[var(--color-text-primary)]">
                {demarche.delaiTypique}
              </p>
            </div>
          </div>
          {demarche.coutIndicatif ? (
            <div className="flex items-center gap-3 rounded-lg border border-[var(--color-border)]/30 bg-[var(--color-surface)] p-4">
              <span aria-hidden="true" className="text-lg">
                💶
              </span>
              <div>
                <p className="text-xs font-medium text-[var(--color-text-primary)]/60">
                  Coût indicatif
                </p>
                <p className="text-sm font-medium text-[var(--color-text-primary)]">
                  {demarche.coutIndicatif}
                </p>
              </div>
            </div>
          ) : null}
        </div>

        {/* Timeline */}
        <section className="mt-10" aria-labelledby="parcours-heading">
          <h2 id="parcours-heading" className="sr-only">
            Parcours pas à pas
          </h2>
          <DemarcheTimeline parcours={demarche.parcours} />
        </section>

        {/* Prérequis */}
        {demarche.prerequis.length > 0 ? (
          <section className="mt-10" aria-labelledby="prerequis-heading">
            <h2
              id="prerequis-heading"
              className="font-display text-xl font-semibold text-[var(--color-text-primary)] md:text-2xl"
            >
              Prérequis
            </h2>
            <ul className="mt-4 space-y-2">
              {demarche.prerequis.map((p, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 text-sm text-[var(--color-text-primary)]/85"
                >
                  <span aria-hidden="true" className="mt-0.5 text-[var(--color-primary)]">
                    ✓
                  </span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Documents */}
        {demarche.documentsRequis.length > 0 ? (
          <section className="mt-10" aria-labelledby="documents-heading">
            <h2
              id="documents-heading"
              className="font-display text-xl font-semibold text-[var(--color-text-primary)] md:text-2xl"
            >
              Documents à préparer
            </h2>
            <ul className="mt-4 space-y-2">
              {demarche.documentsRequis.map((d, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 text-sm text-[var(--color-text-primary)]/85"
                >
                  <span aria-hidden="true" className="mt-0.5 text-[var(--color-text-primary)]/50">
                    📄
                  </span>
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* CTA principal */}
        <aside className="mt-10 rounded-xl border-2 border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 p-6">
          <h2 className="font-display text-lg font-semibold text-[var(--color-text-primary)]">
            Prendre contact
          </h2>
          <div className="mt-4">
            <DemarcheCta
              demarcheSlug={demarche.slug}
              demarcheTitre={demarche.titre}
              quiContacter={demarche.quiContacter}
              paroisse={paroisseCtaInfo}
              urgencyPhone={settings?.urgencyPhone ?? undefined}
            />
          </div>
        </aside>

        {/* FAQ */}
        {demarche.schemaFaq.length > 0 ? (
          <section className="mt-10" aria-labelledby="faq-heading">
            <h2
              id="faq-heading"
              className="font-display text-xl font-semibold text-[var(--color-text-primary)] md:text-2xl"
            >
              Questions fréquentes
            </h2>
            <div className="mt-4">
              <FaqAccordion items={demarche.schemaFaq} headingId="faq-heading" />
            </div>
          </section>
        ) : null}

        {/* Liens complémentaires */}
        {demarche.liensComplementaires.length > 0 ? (
          <section className="mt-10" aria-labelledby="liens-heading">
            <h2
              id="liens-heading"
              className="font-display text-xl font-semibold text-[var(--color-text-primary)] md:text-2xl"
            >
              Liens complémentaires
            </h2>
            <ul className="mt-4 space-y-2">
              {demarche.liensComplementaires.map((lien, i) => (
                <li key={i}>
                  <Link
                    href={lien.url}
                    className="inline-flex items-center gap-1.5 text-sm text-[var(--color-primary)] underline-offset-4 hover:underline focus:outline-none focus-visible:underline"
                    {...(lien.isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  >
                    {lien.label}
                    {lien.isExternal ? (
                      <span aria-hidden="true" className="text-xs">
                        ↗
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Démarches connexes */}
        {related.length > 0 ? (
          <div className="mt-12">
            <RelatedDemarches demarches={related} currentParoisseSlug={safeParoisseSlug} />
          </div>
        ) : null}

        {/* Footer */}
        <div className="mt-16">
          <SiteFooter />
        </div>
      </article>
    </main>
  )
}
