import type { Metadata } from 'next'
import { Suspense } from 'react'
import { headers } from 'next/headers'

import { getEnv } from '../../lib/env'
import { getCurrentUser } from '../../lib/auth/getCurrentUser'
import { getAllParoisses } from '../../lib/payload/getParoisses'
import { getSetting } from '../../lib/payload/getSettings'
import { getBranding } from '../../lib/payload/getBranding'
import { getHomeFeed } from '../../lib/home/get-home-feed'
import { getIntentionDuJour } from '../../lib/prier/getIntentionDuJour'
import { getNextMass } from '../../lib/horaires/get-next-mass'
import { logger } from '../../lib/logger'
import { buildPageMetadata } from '../../lib/seo/build-page-metadata'
import { buildOrganization } from '../../lib/seo/schema/build-organization'
import { buildWebsite } from '../../lib/seo/schema/build-website'
import { getCurrentSeason } from '../../lib/liturgique/get-current-season'
import { JsonLd } from '../../components/seo/json-ld'

import { HomeHero } from '../../components/home/home-hero'
import { TodayLiturgicalStrip } from '../../components/home/today-strip'
import { HomeFeed } from '../../components/home/home-feed'
import { HomeFeedSkeleton } from '../../components/home/home-feed-skeleton'
import { HomeEntryCard } from '../../components/home/entry-card'
import { HomeFeedFilter } from '../../components/home/home-feed-filter'
import { VieParoisseSectionGuarded } from '../../components/home/vie-paroisse-section-guarded'
import { SiteFooter } from '../../components/footer/site-footer'
import { NotifBanner } from '../../components/home/notif-banner'
import { SigninBanner } from '../../components/home/signin-banner'
import { WelcomeToast } from '../../components/home/welcome-toast'

import type { FeedType } from '../../lib/home/types'
import { VALID_PAROISSES } from '../../lib/feed/params'

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const VALID_PAROISSE_SET = new Set<string>(VALID_PAROISSES)

function resolveParoisseSlug(
  urlSlug: string | undefined,
  userParoisseSlug: string | undefined,
  defaultParishSlug: string | undefined,
): string {
  if (urlSlug && VALID_PAROISSE_SET.has(urlSlug)) return urlSlug
  if (userParoisseSlug && VALID_PAROISSE_SET.has(userParoisseSlug)) return userParoisseSlug
  if (defaultParishSlug && VALID_PAROISSE_SET.has(defaultParishSlug)) return defaultParishSlug
  return 'bethleem'
}

export const dynamic = 'force-dynamic'

export async function generateMetadata({ searchParams }: HomePageProps): Promise<Metadata> {
  const resolvedParams = await searchParams
  const rawSlug = typeof resolvedParams.paroisse === 'string' ? resolvedParams.paroisse : undefined
  const paroisseSlug =
    rawSlug !== undefined && VALID_PAROISSE_SET.has(rawSlug) ? rawSlug : 'bethleem'

  const [paroisses, branding] = await Promise.all([getAllParoisses(), getBranding()])
  const paroisse = paroisses.find((p) => p.slug === paroisseSlug)
  const paroisseName = paroisse?.nom ?? 'Nîmes Sud-Ouest'

  const title = `Paroisse ${paroisseName} — actualités, messes et vie communautaire`
  const description = `Vie de la paroisse ${paroisseName} à Nîmes : prochaines messes, annonces, événements, intentions de prière.`
  // Canonical stable sur "/" : le paramètre ?paroisse est un filtre client, pas
  // une variante de page. Eviter le duplicate-content entre /, /?paroisse=bethleem, etc.
  const canonical = '/'

  return buildPageMetadata({
    title,
    description,
    canonical,
    image: branding.ogDefaultImageUrl ?? null,
    type: 'website',
    siteName: branding.appName ?? 'Paroisse Nîmes Sud-Ouest',
    locale: 'fr_FR',
  })
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const start = Date.now()
  const resolvedParams = await searchParams
  const rawSlug = typeof resolvedParams.paroisse === 'string' ? resolvedParams.paroisse : undefined

  // Parallel fetch of all sources
  const [user, paroisses, settings, branding] = await Promise.all([
    getCurrentUser().catch((err: unknown) => {
      logger.warn(
        { source: 'user', errorMessage: err instanceof Error ? err.message : String(err) },
        'home.fetch_fail',
      )
      return null
    }),
    getAllParoisses().catch((err: unknown) => {
      logger.warn(
        { source: 'paroisses', errorMessage: err instanceof Error ? err.message : String(err) },
        'home.fetch_fail',
      )
      return []
    }),
    getSetting().catch((err: unknown) => {
      logger.warn(
        { source: 'settings', errorMessage: err instanceof Error ? err.message : String(err) },
        'home.fetch_fail',
      )
      return null
    }),
    getBranding().catch((err: unknown) => {
      logger.warn(
        { source: 'branding', errorMessage: err instanceof Error ? err.message : String(err) },
        'home.fetch_fail',
      )
      return null
    }),
  ])

  const defaultParishSlug =
    settings?.defaultParish &&
    typeof settings.defaultParish === 'object' &&
    'slug' in settings.defaultParish
      ? settings.defaultParish.slug
      : 'bethleem'

  const userParoisseSlug =
    user?.paroisse && typeof user.paroisse === 'object' && 'slug' in user.paroisse
      ? user.paroisse.slug
      : undefined

  const paroisseSlug = resolveParoisseSlug(rawSlug, userParoisseSlug, defaultParishSlug)
  const paroisse = paroisses.find((p) => p.slug === paroisseSlug)

  const typeParam = typeof resolvedParams.type === 'string' ? resolvedParams.type : 'tout'
  const feedType: FeedType = ['annonces', 'evenements', 'homelies'].includes(typeParam)
    ? (typeParam as FeedType)
    : 'tout'

  // Détection iOS côté serveur pour le CTA itinéraire (Apple Maps)
  const userAgent = (await headers()).get('user-agent') ?? ''
  const isIOS = /iPad|iPhone|iPod/.test(userAgent)

  const [feedResult, intention, initialNextMass] = await Promise.all([
    getHomeFeed({ paroisseSlug, type: feedType }).catch((err: unknown) => {
      logger.warn(
        { source: 'feed', errorMessage: err instanceof Error ? err.message : String(err) },
        'home.fetch_fail',
      )
      return { docs: [], nextCursor: null, hasMore: false }
    }),
    getIntentionDuJour().catch((err: unknown) => {
      logger.warn(
        { source: 'intention', errorMessage: err instanceof Error ? err.message : String(err) },
        'home.fetch_fail',
      )
      return null
    }),
    getNextMass({ paroisseSlug }).catch((err: unknown) => {
      logger.warn(
        { source: 'nextMass', errorMessage: err instanceof Error ? err.message : String(err) },
        'home.fetch_fail',
      )
      return null
    }),
  ])

  const liturgicalSeason = getCurrentSeason()

  const prierAccent = (() => {
    if (!liturgicalSeason) return '#7b5ea7'
    if (liturgicalSeason === 'avent' || liturgicalSeason === 'careme') return '#7b5ea7'
    if (liturgicalSeason === 'paques' || liturgicalSeason === 'noel') return '#c9a84c'
    if (liturgicalSeason === 'temps-ordinaire') return '#7a9e7e'
    return '#7b5ea7'
  })()

  const durationMs = Date.now() - start
  logger.debug(
    { userId: user?.id, paroisseSlug, durationMs, feedItemsCount: feedResult.docs.length },
    'home.render',
  )

  const notifCount = user ? 0 : 0 // Fetched client-side by NotifBanner

  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL

  const organizationLd = buildOrganization({
    name: branding?.appName ?? 'Paroisses Nîmes Sud-Ouest',
    url: siteUrl,
    logo: branding?.ogDefaultImageUrl ?? null,
    description: branding?.metaDescription ?? null,
  })

  const websiteLd = buildWebsite({
    name: branding?.appName ?? 'Paroisses Nîmes Sud-Ouest',
    url: siteUrl,
  })

  return (
    <>
      <JsonLd data={organizationLd} />
      <JsonLd data={websiteLd} />

      {user ? (
        <Suspense fallback={null}>
          <NotifBanner initialCount={notifCount} />
        </Suspense>
      ) : null}

      {paroisse ? (
        <HomeHero paroisse={paroisse} user={user} initialNextMass={initialNextMass} isIOS={isIOS} />
      ) : null}

      {!user ? (
        <Suspense fallback={null}>
          <SigninBanner />
        </Suspense>
      ) : null}

      <main id="home-main" className="mx-auto max-w-6xl space-y-8 px-4 py-6">
        <Suspense
          fallback={
            <div className="bg-muted h-32 animate-pulse rounded-xl md:h-32" aria-hidden="true" />
          }
        >
          <TodayLiturgicalStrip intention={intention} />
        </Suspense>

        <section aria-labelledby="home-feed-heading" className="space-y-4">
          <h2
            id="home-feed-heading"
            className="text-xl font-semibold text-[var(--color-text-primary)]"
          >
            Actualités
          </h2>
          <HomeFeedFilter />
          <Suspense fallback={<HomeFeedSkeleton />}>
            <HomeFeed
              initialItems={feedResult.docs}
              nextCursor={feedResult.nextCursor}
              hasMore={feedResult.hasMore}
              paroisseSlug={paroisseSlug}
              type={feedType}
            />
          </Suspense>
        </section>

        <Suspense fallback={null}>
          <VieParoisseSectionGuarded user={user} paroisseSlug={paroisseSlug} />
        </Suspense>

        <section aria-labelledby="home-entry-heading">
          <h2
            id="home-entry-heading"
            className="mb-4 text-xl font-semibold text-[var(--color-text-primary)]"
          >
            Accès rapide
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <HomeEntryCard
              title="Prier"
              description="Lectures du jour, homélies, intentions de prière."
              cta="Lectures, homélies, intentions →"
              href="/prier"
              accentColor={prierAccent}
              icon="prayer"
              ariaLabel="Aller à la rubrique Prier"
            />
            <HomeEntryCard
              title="Communauté"
              description="Calendrier, groupes, missions de bénévolat."
              cta="Calendrier, groupes, bénévolat →"
              href="/communaute"
              accentColor="var(--color-primary)"
              icon="community"
              ariaLabel="Aller à la rubrique Communauté"
            />
            <HomeEntryCard
              title="Démarches"
              description="Baptême, mariage, confession…"
              cta="Voir les démarches →"
              href="/demarches"
              accentColor="var(--color-tertiary)"
              icon="procedures"
              ariaLabel="Aller à la rubrique Démarches"
            />
          </div>
        </section>
      </main>

      <SiteFooter />

      {user?.id && paroisse ? (
        <WelcomeToast userId={String(user.id)} paroisseName={paroisse.nom} />
      ) : null}
    </>
  )
}
