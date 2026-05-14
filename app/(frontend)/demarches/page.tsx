import type { Metadata } from 'next'
import Link from 'next/link'

import { SiteFooter } from '../../../components/footer/site-footer'
import { HubPlausibleTracker } from '../../../components/demarches/hub-plausible-tracker'
import { NotSureBlock } from '../../../components/demarches/not-sure-block'
import { OrientationQuickPicker } from '../../../components/demarches/orientation-quick-picker'
import { TrackedDemarcheCard } from '../../../components/demarches/tracked-demarche-card'
import { TrackedFaqAccordion } from '../../../components/demarches/tracked-faq-accordion'
import { JsonLd } from '../../../components/seo/json-ld'

import { DEMARCHES } from '../../../lib/demarches/catalog'
import {
  getContactForDemarche,
  getDemarcheForParoisse,
} from '../../../lib/demarches/get-contact-for-paroisse'
import type { Demarche } from '../../../lib/demarches/schema'
import { getEnv } from '../../../lib/env'
import { logger } from '../../../lib/logger'
import { getAllParoisses } from '../../../lib/payload/getParoisses'
import { getSetting } from '../../../lib/payload/getSettings'
import { buildPageMetadata } from '../../../lib/seo/build-page-metadata'
import { buildBreadcrumb, buildFaqPage } from '../../../lib/seo/schema'
import { getVeilleObsequesContact } from '../../../lib/veille-obseques/get-contact'

export const revalidate = 86400

const PAROISSE_SLUGS = new Set([
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
])

const HUB_FAQ: { question: string; reponse: string }[] = [
  {
    question: 'Faut-il être baptisé pour entrer dans une église&nbsp;?',
    reponse:
      'Non. Les églises sont ouvertes à tous, sans condition. Tu peux y entrer librement, par curiosité, pour te poser, ou simplement pour découvrir.',
  },
  {
    question: 'Combien coûte un sacrement&nbsp;?',
    reponse:
      "Rien de fixé. L'Église ne tarife pas les sacrements. Une offrande libre, à la mesure de tes moyens, est proposée pour participer aux frais.",
  },
  {
    question:
      "Suis-je obligé·e d'habiter dans la paroisse pour faire baptiser mon enfant ici&nbsp;?",
    reponse:
      'Non. Une préférence est donnée à la paroisse de résidence, mais une autre paroisse peut accueillir ta demande, avec un simple accord entre paroisses.',
  },
  {
    question: "Que faire si je n'ai pas tous les papiers requis&nbsp;?",
    reponse:
      "Contacte-nous avant tout. Nous t'aiderons à reconstituer ce qui peut l'être, et nous t'expliquerons ce qui est vraiment indispensable.",
  },
  {
    question:
      "Mes enfants ne sont pas baptisés, mais je veux qu'ils participent à la catéchèse — c'est possible&nbsp;?",
    reponse:
      'Oui, totalement. La catéchèse est ouverte à tous les enfants, baptisés ou non. Beaucoup découvrent la foi par ce chemin, et choisissent ensuite librement.',
  },
  {
    question:
      'Je suis remarié·e civilement, en union libre, ou divorcé·e — puis-je communier&nbsp;?',
    reponse:
      "C'est une question délicate et personnelle. N'hésite pas à en parler simplement avec un prêtre — il y a presque toujours un chemin possible.",
  },
  {
    question: "Je suis hospitalisé·e — comment recevoir un sacrement à l'hôpital&nbsp;?",
    reponse:
      "Contacte l'aumônerie de ton hôpital ou ta paroisse. Un prêtre peut se déplacer à ta chambre pour la confession, la communion ou l'onction des malades.",
  },
  {
    question: 'Je veux devenir catholique adulte, par où commencer&nbsp;?',
    reponse:
      "C'est le catéchuménat : un cheminement libre, sans engagement initial, accompagné par des paroissiens. Contacte la paroisse, on te présentera la démarche.",
  },
]

// Mapping démarche -> groupe orientation (utilisé pour le picker + sections)
const GROUP_TITLES = {
  enfant: 'Pour mon enfant',
  deuil: "Quand l'épreuve frappe",
  'sacrement-perso': 'Pour moi (sacrement)',
  curieux: 'Je découvre, je reviens',
} as const

type Group = keyof typeof GROUP_TITLES

const DEMARCHE_GROUPS: Record<Demarche['slug'], Group> = {
  bapteme: 'enfant',
  'premiere-communion': 'enfant',
  'profession-de-foi': 'enfant',
  obseques: 'deuil',
  confirmation: 'sacrement-perso',
  mariage: 'sacrement-perso',
  confession: 'sacrement-perso',
  'premiere-fois': 'curieux',
} as const

const GROUP_ORDER: Group[] = ['enfant', 'sacrement-perso', 'deuil', 'curieux']

interface DemarchesPageProps {
  searchParams: Promise<{ paroisse?: string }>
}

export async function generateMetadata({ searchParams }: DemarchesPageProps): Promise<Metadata> {
  const { paroisse } = await searchParams
  const safeParoisse = paroisse && PAROISSE_SLUGS.has(paroisse) ? paroisse : null
  const canonical = '/demarches'
  const title = 'Démarches catholiques — Baptême, mariage, obsèques — Nîmes Sud-Ouest'
  const description =
    "Baptême, première communion, mariage, obsèques, confession, première fois à l'église : voici comment commencer une démarche dans nos 5 paroisses du Nîmes Sud-Ouest."
  return buildPageMetadata({
    title: title.slice(0, 60),
    description: description.slice(0, 160),
    canonical: safeParoisse ? `${canonical}?paroisse=${safeParoisse}` : canonical,
    type: 'website',
  })
}

export default async function DemarchesHubPage({ searchParams }: DemarchesPageProps) {
  const startMs = Date.now()
  const { paroisse } = await searchParams
  const safeParoisseSlug = paroisse && PAROISSE_SLUGS.has(paroisse) ? paroisse : null

  const settings = await getSetting().catch(() => null)
  let selectedParoisse: Awaited<ReturnType<typeof getAllParoisses>>[number] | null = null
  if (safeParoisseSlug) {
    const all = await getAllParoisses().catch(() => [])
    selectedParoisse = all.find((p) => p.slug === safeParoisseSlug) ?? null
  }

  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')

  logger.debug(
    { paroisseSlug: safeParoisseSlug, durationMs: Date.now() - startMs },
    'demarches.page_view',
  )

  // Compile FAQ globale (hub) + 1 question par démarche, max 50 entrées (cf. AC-7)
  const allFaqItems = [
    ...HUB_FAQ.map((it) => ({
      question: stripNbsp(it.question),
      reponse: stripNbsp(it.reponse),
    })),
    ...DEMARCHES.flatMap((d) =>
      d.schemaFaq.map((it) => ({
        question: stripNbsp(it.question),
        reponse: stripNbsp(it.reponse),
      })),
    ),
  ].slice(0, 50)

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

  const faqSchema = buildFaqPage(
    allFaqItems.map((it) => ({ question: it.question, answer: it.reponse })),
  )

  const jsonLd = [breadcrumbSchema, itemListSchema, faqSchema]

  // Résolution du contact générique pour le bloc "Tu ne trouves pas"
  const fallbackDemarche = DEMARCHES.find((d) => d.slug === 'premiere-fois') ?? DEMARCHES[0]
  if (!fallbackDemarche) {
    throw new Error('Catalogue des démarches vide — invariant violé')
  }
  const contactNotSure = getContactForDemarche({
    demarche: fallbackDemarche,
    paroisse: selectedParoisse
      ? {
          nom: selectedParoisse.nom,
          telephone: selectedParoisse.telephone ?? null,
          email: selectedParoisse.email ?? null,
        }
      : null,
    settings: {
      urgencyPhone: settings?.urgencyPhone ?? '06 08 93 81 07',
      urgencyLabel: settings?.urgencyLabel ?? 'Veille obsèques',
    },
  })

  const urgencyPhone = settings?.urgencyPhone ?? '06 08 93 81 07'
  const veilleContact = await getVeilleObsequesContact().catch(() => ({
    phoneE164: '+33608938107',
    phoneDisplay: '06 08 93 81 07',
  }))

  // Regrouper démarches par groupe d'orientation
  const grouped = GROUP_ORDER.reduce<Record<Group, Demarche[]>>(
    (acc, g) => {
      acc[g] = []
      return acc
    },
    { enfant: [], 'sacrement-perso': [], deuil: [], curieux: [] },
  )
  for (const d of DEMARCHES) {
    const personalised = getDemarcheForParoisse(d, safeParoisseSlug)
    const group = DEMARCHE_GROUPS[d.slug]
    if (group) grouped[group].push(personalised)
  }

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16">
      <HubPlausibleTracker paroisseSlug={safeParoisseSlug} />
      <JsonLd data={jsonLd} />

      {/* Bandeau veille obsèques */}
      <div role="alert" className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
        <p className="text-sm text-stone-800">
          <strong>Urgence obsèques</strong> — un prêtre vous répond 24h/24 :
          <a
            href={`tel:${veilleContact.phoneE164}`}
            data-plausible-event-name="obseques-tel-click"
            className="ml-2 inline-flex items-center gap-1 rounded-md bg-stone-900 px-2.5 py-1 text-sm font-semibold text-white hover:bg-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2"
          >
            {veilleContact.phoneDisplay}
          </a>
          <Link
            href="/veille-obseques"
            className="ml-3 text-sm font-medium text-stone-700 underline-offset-2 hover:underline"
          >
            En savoir plus →
          </Link>
        </p>
      </div>

      {/* Hero */}
      <header className="pt-8 md:pt-12">
        <p className="text-sm font-medium text-[var(--color-primary)]">Démarches</p>
        <h1 className="font-display mt-2 text-3xl font-semibold text-[var(--color-text-primary)] md:text-5xl">
          Les démarches catholiques
        </h1>
        <p className="mt-3 max-w-2xl text-base text-[var(--color-text-primary)]/80 md:text-lg">
          Sacrements, accueil, écoute&nbsp;: trouve la bonne porte d&apos;entrée.
        </p>
      </header>

      {/* Bandeau pré-filtrage paroisse */}
      {selectedParoisse ? (
        <div
          role="status"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/5 px-4 py-3 text-sm"
        >
          <p>
            Démarches pour la paroisse <strong>{selectedParoisse.nom}</strong>. Le contact prêtre
            sera adapté.
          </p>
          <Link
            href="/demarches"
            className="text-[var(--color-primary)] underline-offset-4 hover:underline focus:outline-none focus-visible:underline"
          >
            Voir toutes les démarches sans filtre
          </Link>
        </div>
      ) : null}

      {/* Orientation rapide */}
      <div className="mt-8">
        <OrientationQuickPicker />
      </div>

      {/* Sections de démarches par groupe */}
      <div className="mt-10 space-y-12">
        {GROUP_ORDER.map((group) =>
          grouped[group].length === 0 ? null : (
            <section
              key={group}
              id={`group-${group}`}
              aria-labelledby={`group-${group}-heading`}
              tabIndex={-1}
              className="scroll-mt-24"
            >
              <h2
                id={`group-${group}-heading`}
                className="font-display text-2xl font-semibold text-[var(--color-text-primary)] md:text-3xl"
              >
                {GROUP_TITLES[group]}
              </h2>
              <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {grouped[group].map((d) => (
                  <li key={d.slug} data-demarche-card>
                    <TrackedDemarcheCard
                      demarche={d}
                      paroisseSlug={safeParoisseSlug}
                      urgencyPhone={urgencyPhone}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ),
        )}
      </div>

      {/* Bloc "Tu ne trouves pas ?" */}
      <div className="mt-12">
        <NotSureBlock contact={contactNotSure} paroisseSlug={safeParoisseSlug} />
      </div>

      {/* FAQ commune */}
      <section aria-labelledby="faq-heading" className="mt-12">
        <h2
          id="faq-heading"
          className="font-display text-2xl font-semibold text-[var(--color-text-primary)] md:text-3xl"
        >
          Questions fréquentes
        </h2>
        <p className="mt-2 text-sm text-[var(--color-text-primary)]/70">
          Les réponses aux questions qui reviennent le plus souvent.
        </p>
        <div className="mt-5">
          <TrackedFaqAccordion
            items={HUB_FAQ.map((it) => ({
              question: stripNbsp(it.question),
              reponse: stripNbsp(it.reponse),
            }))}
            headingId="faq-heading"
          />
        </div>
      </section>

      <div className="mt-16">
        <SiteFooter />
      </div>
    </main>
  )
}

/** Retire les NBSP HTML utilisés pour la typographie d'écran avant de sortir dans JSON-LD. */
function stripNbsp(text: string): string {
  return text.replace(/&nbsp;/g, ' ')
}
