import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { headers } from 'next/headers'

import { getParoisseBySlug } from '../../../../lib/payload/getParoisses'
import { getNextMass } from '../../../../lib/horaires/get-next-mass'
import { getRecentAnnoncesByParoisse } from '../../../../lib/paroisses/get-recent-annonces'
import { getUpcomingEvenementsByParoisse } from '../../../../lib/paroisses/get-upcoming-evenements'
import { getEapForParoisse } from '../../../../lib/paroisses/get-eap-for-paroisse'
import {
  getFeuilleMetadata,
  type FeuilleMetadata,
} from '../../../../lib/feuille-paroissiale/get-metadata'
import { buildPageMetadata } from '../../../../lib/seo/build-page-metadata'
import { buildChurch, buildBreadcrumb } from '../../../../lib/seo/schema'
import { getEnv } from '../../../../lib/env'
import { logger } from '../../../../lib/logger'
import { HorairesSchema } from '../../../../lib/validation/horaires'

import { ParishHero } from '../../../../components/paroisses/parish-hero'
import { HorairesTable } from '../../../../components/paroisses/horaires-table'
import { ParishStaticMap } from '../../../../components/paroisses/static-map'
import { EapPreview } from '../../../../components/paroisses/eap-preview'
import { DemarchesCta } from '../../../../components/paroisses/demarches-cta'
import { FeuilleDownloadButton } from '../../../../components/paroisses/feuille-download-button'
import { LexicalDescription } from '../../../../components/paroisses/lexical-description'
import { AnnonceCard } from '../../../../components/feed/annonce-card'
import { EventTeaserCard } from '../../../../components/home/event-teaser-card'
import { NextMassCountdown } from '../../../../components/home/next-mass-countdown'
import { SiteFooter } from '../../../../components/footer/site-footer'
import ParishEnrichmentBanner from '../../../../components/parish-enrichment-banner/parish-enrichment-banner'

export const revalidate = 1800

const PAROISSE_SLUGS = [
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
]

export function generateStaticParams() {
  return PAROISSE_SLUGS.map((slug) => ({ slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  try {
    const paroisse = await getParoisseBySlug(slug)
    const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL
    const canonical = `${siteUrl.replace(/\/$/, '')}/paroisses/${slug}`
    const title = `Paroisse ${paroisse.nom} — Nîmes Sud-Ouest — Messes, événements, contact`
    const description = `Vie de la paroisse ${paroisse.nom} à Nîmes : prochaines messes, événements, prêtre référent, démarches sacramentelles. Adresse : ${paroisse.adresse ?? ''}.`
    return buildPageMetadata({
      title,
      description: description.slice(0, 160),
      canonical,
      image: paroisse.photoCouvUrl,
      imageAlt: `Photo de la paroisse ${paroisse.nom}`,
      type: 'website',
    })
  } catch {
    return buildPageMetadata({
      title: 'Paroisse — Nîmes Sud-Ouest',
      canonical: `${getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')}/paroisses/${slug}`,
    })
  }
}

interface Props {
  params: Promise<{ slug: string }>
}

const DAY_MAP: Record<string, string> = {
  lundi: 'Monday',
  mardi: 'Tuesday',
  mercredi: 'Wednesday',
  jeudi: 'Thursday',
  vendredi: 'Friday',
  samedi: 'Saturday',
  dimanche: 'Sunday',
}

function buildOpeningHours(
  horaires: unknown,
): { dayOfWeek: string; opens: string; closes: string }[] {
  const parsed = HorairesSchema.safeParse(horaires)
  if (!parsed.success) return []

  const h = parsed.data
  const out: { dayOfWeek: string; opens: string; closes: string }[] = []

  if (h.samedi) {
    out.push({ dayOfWeek: 'Saturday', opens: h.samedi, closes: addDuration(h.samedi, 90) })
  }
  if (h.dimanche) {
    out.push({ dayOfWeek: 'Sunday', opens: h.dimanche, closes: addDuration(h.dimanche, 90) })
  }
  for (const entry of h.semaine) {
    out.push({
      dayOfWeek: DAY_MAP[entry.jour] ?? entry.jour,
      opens: entry.heure,
      closes: addDuration(entry.heure, 60),
    })
  }
  return out
}

function addDuration(time: string, minutes: number): string {
  const parts = time.split(':')
  const h = Number(parts[0])
  const m = Number(parts[1])
  const total = h * 60 + m + minutes
  const nh = Math.floor(total / 60) % 24
  const nm = total % 60
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`
}

export default async function ParoisseSlugPage({ params }: Props) {
  const { slug } = await params
  const nonce = (await headers()).get('x-middleware-request-x-nonce') ?? undefined

  let paroisse
  try {
    paroisse = await getParoisseBySlug(slug)
  } catch {
    notFound()
  }

  const startMs = Date.now()
  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')

  const [nextMass, recentAnnonces, upcomingEvenements, eap, feuilleMeta] = await Promise.all([
    getNextMass({ paroisseSlug: slug }).catch(() => null),
    getRecentAnnoncesByParoisse({ paroisseSlug: slug, limit: 6 }),
    getUpcomingEvenementsByParoisse({ paroisseSlug: slug, limit: 6, days: 30 }),
    getEapForParoisse({ paroisseId: paroisse.id, limit: 3 }).catch(() => []),
    getFeuilleMetadata(slug).catch((): FeuilleMetadata => ({ weekIso: '', exists: false })),
  ])

  const hasGps = paroisse.coordonneesGps?.lat != null && paroisse.coordonneesGps.lng != null

  logger.debug({ slug, hasGps, durationMs: Date.now() - startMs }, 'paroisse.page_view')

  const openingHours = buildOpeningHours(
    paroisse.horairesActifs === 'ete' ? paroisse.horairesEte : paroisse.horairesHiver,
  )

  const gps = hasGps ? paroisse.coordonneesGps : undefined

  const churchSchema = buildChurch({
    name: `Paroisse ${paroisse.nom}`,
    url: `${siteUrl}/paroisses/${slug}`,
    image: paroisse.photoCouvUrl,
    telephone: paroisse.telephone,
    email: paroisse.email,
    address: paroisse.adresse
      ? { streetAddress: paroisse.adresse, addressLocality: 'Nîmes' }
      : undefined,
    geo: gps
      ? {
          latitude: gps.lat ?? 0,
          longitude: gps.lng ?? 0,
        }
      : undefined,
    openingHours: openingHours.length ? openingHours : undefined,
    religion: 'Catholic',
    parentOrganization: {
      name: 'Diocèse de Nîmes',
      url: 'https://nimes-catholique.fr',
    },
    areaServed: { name: 'Nîmes' },
  })

  const breadcrumbSchema = buildBreadcrumb([
    { name: 'Accueil', item: siteUrl },
    { name: 'Paroisses', item: `${siteUrl}/paroisses` },
    { name: paroisse.nom, item: `${siteUrl}/paroisses/${slug}` },
  ])

  const jsonLd = [churchSchema, breadcrumbSchema]

  return (
    <main className="mx-auto max-w-6xl px-4 pb-12">
      {paroisse.statutEnrichissement !== 'complet' ? <ParishEnrichmentBanner slug={slug} /> : null}
      <script
        nonce={nonce}
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <div className="pt-6 md:pt-10">
        <ParishHero
          nom={paroisse.nom}
          adresse={paroisse.adresse}
          photoCouvUrl={paroisse.photoCouvUrl}
          couleur={paroisse.couleur}
        />
      </div>

      {/* Next Mass */}
      <div className="mt-6">
        <NextMassCountdown initial={nextMass} />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left column: horaires + description + map */}
        <div className="space-y-8 lg:col-span-7">
          <HorairesTable
            horairesEte={paroisse.horairesEte}
            horairesHiver={paroisse.horairesHiver}
            horairesActifs={paroisse.horairesActifs}
            adoration={paroisse.adoration}
            confession={paroisse.confession}
            chapelet={paroisse.chapelet}
          />

          {/* Identity / Description */}
          <section aria-labelledby="identite-heading">
            <h2 id="identite-heading" className="font-display text-xl font-semibold md:text-2xl">
              Identité
            </h2>
            <div className="mt-4">
              <LexicalDescription content={paroisse.description} nom={paroisse.nom} />
            </div>
          </section>

          {/* Map */}
          {hasGps ? (
            <section aria-labelledby="acces-heading">
              <h2 id="acces-heading" className="font-display text-xl font-semibold md:text-2xl">
                Accès
              </h2>
              <div className="mt-4">
                <ParishStaticMap
                  lat={paroisse.coordonneesGps?.lat ?? 0}
                  lng={paroisse.coordonneesGps?.lng ?? 0}
                  nom={paroisse.nom}
                />
              </div>
            </section>
          ) : null}
        </div>

        {/* Right column: équipe, feuille, annonces, événements, démarches, contact */}
        <div className="space-y-8 lg:col-span-5">
          <EapPreview membres={eap} paroisseSlug={slug} />

          {feuilleMeta.exists ? (
            <FeuilleDownloadButton
              paroisseSlug={slug}
              paroisseNom={paroisse.nom}
              weekIso={feuilleMeta.weekIso}
              byteSize={feuilleMeta.byteSize}
              generatedAt={feuilleMeta.lastModified}
            />
          ) : null}

          {/* Recent Annonces */}
          <section aria-labelledby="annonces-heading">
            <h2 id="annonces-heading" className="font-display text-xl font-semibold md:text-2xl">
              Annonces récentes
            </h2>
            {recentAnnonces.length > 0 ? (
              <div className="mt-4 space-y-4">
                {recentAnnonces.map((annonce) => (
                  <AnnonceCard key={annonce.id} annonce={annonce} showParoisse={false} />
                ))}
                <Link
                  href={`/annonces?paroisse=${slug}`}
                  className="text-primary inline-block text-sm font-medium underline-offset-2 hover:underline"
                >
                  Voir toutes les annonces →
                </Link>
              </div>
            ) : (
              <div className="mt-4">
                <p className="text-muted-foreground text-sm">Aucune annonce récente.</p>
                <Link
                  href={`/annonces?paroisse=${slug}`}
                  className="text-primary mt-1 inline-block text-sm font-medium underline-offset-2 hover:underline"
                >
                  Voir le feed d&apos;annonces →
                </Link>
              </div>
            )}
          </section>

          {/* Upcoming Events */}
          <section aria-labelledby="evenements-heading">
            <h2 id="evenements-heading" className="font-display text-xl font-semibold md:text-2xl">
              Événements à venir
            </h2>
            {upcomingEvenements.length > 0 ? (
              <div className="mt-4 space-y-4">
                {upcomingEvenements.map((event) => (
                  <EventTeaserCard key={event.id} event={event} />
                ))}
                <Link
                  href={`/communaute/calendrier?paroisse=${slug}`}
                  className="text-primary inline-block text-sm font-medium underline-offset-2 hover:underline"
                >
                  Voir tous les événements →
                </Link>
              </div>
            ) : (
              <div className="mt-4">
                <p className="text-muted-foreground text-sm">Aucun événement à venir.</p>
                <Link
                  href={`/communaute/calendrier?paroisse=${slug}`}
                  className="text-primary mt-1 inline-block text-sm font-medium underline-offset-2 hover:underline"
                >
                  Voir le calendrier →
                </Link>
              </div>
            )}
          </section>

          <DemarchesCta paroisseSlug={slug} />

          {/* Contact */}
          {paroisse.telephone || paroisse.email ? (
            <section aria-labelledby="contact-heading">
              <h2 id="contact-heading" className="font-display text-xl font-semibold md:text-2xl">
                Contact
              </h2>
              <div className="bg-card border-border mt-4 space-y-2 rounded-xl border p-4 text-sm">
                {paroisse.telephone ? (
                  <p>
                    <span className="text-muted-foreground">Téléphone : </span>
                    <a
                      href={`tel:${paroisse.telephone}`}
                      className="text-primary font-medium underline-offset-2 hover:underline"
                    >
                      {paroisse.telephone}
                    </a>
                  </p>
                ) : null}
                {paroisse.email ? (
                  <p>
                    <span className="text-muted-foreground">Email : </span>
                    <a
                      href={`mailto:${paroisse.email}`}
                      className="text-primary font-medium underline-offset-2 hover:underline"
                    >
                      {paroisse.email}
                    </a>
                  </p>
                ) : null}
              </div>
            </section>
          ) : null}
        </div>
      </div>

      <div className="mt-12">
        <SiteFooter />
      </div>
    </main>
  )
}
