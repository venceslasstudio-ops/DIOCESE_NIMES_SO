import type { Metadata } from 'next'
import Link from 'next/link'

import { CampagnesDioceseGrid } from '../../../components/dons/campagnes-diocese-grid'
import { DonationChannelCard } from '../../../components/dons/donation-channel-card'
import { DonsPlausibleTracker } from '../../../components/dons/dons-plausible-tracker'
import { MissionsGrid } from '../../../components/dons/missions-grid'
import { TrackedFaqAccordion } from '../../../components/dons/tracked-faq-accordion'
import { TransparenceBanner } from '../../../components/dons/transparence-banner'
import { SiteFooter } from '../../../components/footer/site-footer'
import { JsonLd } from '../../../components/seo/json-ld'

import { DONATION_CHANNELS } from '../../../lib/dons/catalog'
import { getEnv } from '../../../lib/env'
import { logger } from '../../../lib/logger'
import { getPayload } from '../../../lib/payload/getPayloadHMR'
import { buildPageMetadata } from '../../../lib/seo/build-page-metadata'
import { buildBreadcrumb, buildFaqPage, buildOrganization } from '../../../lib/seo/schema'

export const revalidate = 86400

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: 'Soutenir — Denier, quête, missions — Nîmes Sud-Ouest',
    description:
      'Faire un don au denier, soutenir une mission paroissiale ou une famille en difficulté : 6 façons de soutenir l’Église catholique du Nîmes Sud-Ouest. Don déductible des impôts.',
    canonical: '/dons',
    type: 'website',
  })
}

const FAQ_ITEMS = [
  {
    question: 'Mon don est-il vraiment déductible ?',
    reponse:
      'Oui, pour le denier de l’Église et les dons à des fonds dédiés : 66 % de votre don est déductible de votre impôt sur le revenu, dans la limite de 20 % de votre revenu imposable. La plateforme externe émet automatiquement un reçu fiscal.',
  },
  {
    question: 'Quelle est la différence entre denier et quête ?',
    reponse:
      'Le denier est un soutien régulier (mensuel ou annuel) au diocèse, déductible des impôts. La quête en ligne est l’équivalent dématérialisé de l’offrande dominicale : c’est un geste libre lorsque vous ne pouvez pas assister à la messe, non déductible.',
  },
  {
    question: 'Puis-je donner à une paroisse précise ?',
    reponse:
      'Oui. Lors de votre don sur la plateforme du diocèse, vous pouvez indiquer la paroisse que vous souhaitez soutenir. Votre don sera alors affecté à cette paroisse.',
  },
  {
    question: 'Mon don est-il sécurisé ?',
    reponse:
      'Tous les paiements passent par la plateforme officielle du diocèse (donnons-gard-catholique.fr), qui utilise des protocoles bancaires sécurisés. Nous n’avons jamais accès à vos coordonnées bancaires.',
  },
  {
    question: 'Vais-je être sollicité par mail après mon don ?',
    reponse:
      'Non. Notre application ne récupère jamais votre identité ni votre email lors d’un don. La plateforme du diocèse gère les reçus fiscaux selon sa propre politique de confidentialité. Vous ne recevrez aucune sollicitation commerciale de notre part.',
  },
  {
    question: 'Puis-je faire un legs à mon décès ?',
    reponse:
      'Oui, et c’est un geste précieux. Vous pouvez contacter le diocèse pour être accompagné par un notaire dans la rédaction de votre testament. Le legs à l’Église bénéficie des mêmes avantages fiscaux que les donations.',
  },
]

export default async function DonsPage() {
  const startMs = Date.now()
  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')

  logger.debug({ durationMs: Date.now() - startMs }, 'dons.page_view')

  const payload = await getPayload()
  const missionsResult = await payload.find({
    collection: 'missions',
    depth: 1,
    limit: 6,
    sort: '-createdAt',
    where: {
      statut: { equals: 'ouverte' },
    },
  })

  const missions = missionsResult.docs.map((m) => ({
    id: String(m.id),
    titre: m.titre,
    paroisseNom: typeof m.paroisse === 'object' ? ((m.paroisse as { nom?: string }).nom ?? '') : '',
    slug: m.slug ?? String(m.id),
  }))

  // ─── Campagnes diocésaines (cache) ────────────────────────────────────────
  let campagnes: {
    id: string | number
    titre: string
    slug: string
    resume: string
    imageUrl?: string | null
    urlOfficielle: string
    montantCible?: number | null
    montantCollecte?: number | null
    dateDebut?: string | null
    dateFin?: string | null
    categorie: string
    priorite: number
    lastFetchedAt: string | null
  }[] = []
  let lastFetchedAt: Date | null = null

  try {
    const campagnesResult = await payload.find({
      collection: 'campagnes-donations-cache',
      depth: 0,
      limit: 6,
      sort: '-priorite,-dateDebut',
      where: {
        statut: { equals: 'active' },
      },
      overrideAccess: true,
    })
    campagnes = campagnesResult.docs.map((doc) => ({
      id: doc.id,
      titre: doc.titre,
      slug: doc.slug,
      resume: doc.resume,
      imageUrl: doc.imageUrl,
      urlOfficielle: doc.urlOfficielle,
      montantCible: doc.montantCible,
      montantCollecte: doc.montantCollecte,
      dateDebut: doc.dateDebut,
      dateFin: doc.dateFin,
      categorie: doc.categorie,
      priorite: doc.priorite,
      lastFetchedAt: doc.lastFetchedAt,
    }))
    // Calculer le MAX(lastFetchedAt) pour le badge fraîcheur
    if (campagnes.length > 0) {
      const dates = campagnes
        .map((c) => (c.lastFetchedAt ? new Date(c.lastFetchedAt) : null))
        .filter((d): d is Date => d !== null)
      if (dates.length > 0) {
        lastFetchedAt = new Date(Math.max(...dates.map((d) => d.getTime())))
      }
    }
  } catch (err) {
    // Silencieux — la page ne casse jamais si campagnes indisponibles
    logger.warn(
      { error: err instanceof Error ? err.message : String(err) },
      'dons.campagnes.fetch-failed',
    )
  }

  const breadcrumbSchema = buildBreadcrumb([
    { name: 'Accueil', item: siteUrl },
    { name: 'Soutenir nos paroisses', item: `${siteUrl}/dons` },
  ])

  const orgSchema = buildOrganization({
    name: 'Diocèse de Nîmes — Nîmes Sud-Ouest',
    url: siteUrl,
  })

  const donateActionSchema = {
    '@context': 'https://schema.org',
    '@type': 'DonateAction',
    name: 'Faire un don au denier',
    url: 'https://donnons-gard-catholique.fr',
    actionOption: {
      '@type': 'Organization',
      name: 'Diocèse de Nîmes',
      url: 'https://donnons-gard-catholique.fr',
    },
  }

  const webPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Soutenir notre Église',
    url: `${siteUrl}/dons`,
  }

  const faqSchema = buildFaqPage(
    FAQ_ITEMS.map((it) => ({ question: it.question, answer: it.reponse })),
  )

  const jsonLd = [breadcrumbSchema, orgSchema, webPageSchema, donateActionSchema, faqSchema]

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16">
      <DonsPlausibleTracker />
      <JsonLd data={jsonLd} />

      <header className="pt-8 md:pt-12">
        <p className="text-sm font-medium text-[var(--color-primary)]">Soutenir</p>
        <h1 className="font-display mt-2 text-3xl font-semibold text-[var(--color-text-primary)] md:text-5xl">
          Soutenir notre Église
        </h1>
        <p className="mt-3 max-w-2xl text-base text-[var(--color-text-primary)]/80 md:text-lg">
          Le don est une offrande libre, jamais une obligation. Voici les chemins possibles pour
          soutenir nos paroisses, nos missions et nos plus fragiles.
        </p>
        <p className="mt-2 text-sm text-green-700 dark:text-green-400">
          66 % de votre don au denier est déductible de vos impôts.
        </p>
      </header>

      <div className="mt-6">
        <TransparenceBanner />
      </div>

      <section aria-labelledby="canaux-heading" className="mt-10">
        <h2 id="canaux-heading" className="sr-only">
          Canaux de donation
        </h2>
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {DONATION_CHANNELS.map((canal) => (
            <li key={canal.slug}>
              <DonationChannelCard canal={canal} />
            </li>
          ))}
        </ul>
      </section>

      <CampagnesDioceseGrid campagnes={campagnes} lastFetchedAt={lastFetchedAt} />

      {missions.length > 0 ? (
        <section aria-labelledby="missions-heading" className="mt-12">
          <h2
            id="missions-heading"
            className="font-display text-2xl font-semibold text-[var(--color-text-primary)] md:text-3xl"
          >
            Missions paroissiales actives
          </h2>
          <div className="mt-5">
            <MissionsGrid missions={missions} />
          </div>
          <p className="mt-4 text-sm">
            <Link
              href="/communaute/benevolat"
              className="text-[var(--color-primary)] underline-offset-4 hover:underline focus:outline-none focus-visible:underline"
            >
              Voir toutes les missions →
            </Link>
          </p>
        </section>
      ) : (
        <p className="mt-12 text-sm text-[var(--color-text-primary)]/60">
          Aucune campagne en cours. Découvrez les autres façons de soutenir.
        </p>
      )}

      <section aria-labelledby="faq-heading" className="mt-12">
        <h2
          id="faq-heading"
          className="font-display text-2xl font-semibold text-[var(--color-text-primary)] md:text-3xl"
        >
          Questions fréquentes
        </h2>
        <p className="mt-2 text-sm text-[var(--color-text-primary)]/70">
          Les réponses aux questions les plus courantes sur les dons.
        </p>
        <div className="mt-5">
          <TrackedFaqAccordion items={FAQ_ITEMS} headingId="faq-heading" />
        </div>
      </section>

      <section
        aria-labelledby="contact-heading"
        className="mt-12 rounded-xl border border-[var(--color-border)]/30 bg-[var(--color-background)] px-5 py-5 md:px-8 md:py-6"
      >
        <h2 id="contact-heading" className="sr-only">
          Contact
        </h2>
        <p className="text-sm text-[var(--color-text-primary)]/80">
          Tu as une question fiscale ou tu veux faire un don spécifique ? Écris-nous :{' '}
          <a
            href="mailto:secretariat@diocese-nimes.fr"
            className="text-[var(--color-primary)] underline-offset-4 hover:underline focus:outline-none focus-visible:underline"
          >
            secretariat@diocese-nimes.fr
          </a>{' '}
          ou appelle le diocèse.
        </p>
        <p className="mt-2 text-xs text-[var(--color-text-primary)]/60">
          Politique de confidentialité du diocèse :{' '}
          <a
            href="https://donnons-gard-catholique.fr/confidentialite"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--color-primary)] underline-offset-4 hover:underline focus:outline-none focus-visible:underline"
          >
            donnons-gard-catholique.fr/confidentialite
          </a>{' '}
          — ouverte dans un nouvel onglet.
        </p>
      </section>

      <div className="mt-16">
        <SiteFooter />
      </div>
    </main>
  )
}
