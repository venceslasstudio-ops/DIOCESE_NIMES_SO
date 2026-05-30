import type { Metadata } from 'next'
import Link from 'next/link'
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
import { JsonLd } from '../../components/seo/json-ld'

import { HomeHero } from '../../components/home/home-hero'
import { TodayLiturgicalStrip } from '../../components/home/today-strip'
import { HomeFeed } from '../../components/home/home-feed'
import { HomeFeedSkeleton } from '../../components/home/home-feed-skeleton'
import { HomeFeedFilter } from '../../components/home/home-feed-filter'
import { VieParoisseSectionGuarded } from '../../components/home/vie-paroisse-section-guarded'
import { SiteFooter } from '../../components/footer/site-footer'
import { NotifBanner } from '../../components/home/notif-banner'
import { SigninBanner } from '../../components/home/signin-banner'
import { WelcomeToast } from '../../components/home/welcome-toast'
import { Wordmark, IconSearch } from '../../components/design-system/primitives'

import type { FeedType } from '../../lib/home/types'
import { VALID_PAROISSES } from '../../lib/feed/params'

export const dynamic = 'force-dynamic'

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
      <h1 className="sr-only">Paroisses Nîmes Sud-Ouest</h1>
      <JsonLd data={organizationLd} />
      <JsonLd data={websiteLd} />

      {user ? (
        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="bg-muted/40 mx-4 mt-2 h-12 animate-pulse rounded-md"
            />
          }
        >
          <NotifBanner initialCount={notifCount} />
        </Suspense>
      ) : null}

      {/* ── Canvas header: Wordmark + search ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '4px 16px 4px',
        }}
      >
        <Wordmark />
        <Link
          href="/recherche"
          aria-label="Rechercher"
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            background: 'var(--c-neutral-100)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--c-text-secondary)',
            textDecoration: 'none',
          }}
        >
          <IconSearch size={18} color="var(--c-text-secondary)" />
        </Link>
      </div>

      {/* Note: ParishBar is rendered globally by layout via ParishSelector (mode="default" returns null on "/"
          and mode="hero" is only used within HomeHero in old implementation).
          The sticky parish bar on home is provided by the ParishSelector rendered by layout.tsx at top level. */}

      {/* ── HomeHero ── */}
      {paroisse ? (
        <HomeHero paroisse={paroisse} initialNextMass={initialNextMass} isIOS={isIOS} />
      ) : null}

      {/* ── Today strip ── */}
      <Suspense fallback={<div style={{ height: 8 }} aria-hidden="true" />}>
        <TodayLiturgicalStrip intention={intention} />
      </Suspense>

      {/* ── Vie de la paroisse ── */}
      <div>
        {/* Section heading */}
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            padding: '20px 16px 8px',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--ff-ui)',
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--c-text-muted)',
            }}
          >
            Vie de la paroisse
          </span>
          <Link
            href="/vie-paroisse"
            style={{
              fontSize: 12,
              color: 'var(--c-secondary)',
              textDecoration: 'none',
            }}
          >
            Voir tout
          </Link>
        </div>
        <div style={{ padding: '0 16px 6px' }}>
          <Suspense
            fallback={
              <div
                aria-hidden="true"
                className="bg-muted/40 h-24 w-full animate-pulse rounded-lg"
              />
            }
          >
            <VieParoisseSectionGuarded user={user} paroisseSlug={paroisseSlug} />
          </Suspense>
        </div>
      </div>

      {/* ── Annonces récentes ── */}
      <div>
        {/* Section heading */}
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            padding: '20px 16px 8px',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--ff-ui)',
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--c-text-muted)',
            }}
          >
            Annonces récentes
          </span>
          <Suspense
            fallback={
              <div aria-hidden="true" className="bg-muted/40 h-7 w-32 animate-pulse rounded-full" />
            }
          >
            <HomeFeedFilter />
          </Suspense>
        </div>
        <div style={{ padding: '0 16px' }}>
          <Suspense fallback={<HomeFeedSkeleton />}>
            <HomeFeed
              initialItems={feedResult.docs}
              nextCursor={feedResult.nextCursor}
              hasMore={feedResult.hasMore}
              paroisseSlug={paroisseSlug}
              type={feedType}
            />
          </Suspense>
        </div>
      </div>

      {!user ? (
        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="bg-muted/40 mx-4 mt-2 h-14 animate-pulse rounded-md"
            />
          }
        >
          <SigninBanner />
        </Suspense>
      ) : null}

      <SiteFooter />

      {user?.id && paroisse ? (
        <WelcomeToast userId={String(user.id)} paroisseName={paroisse.nom} />
      ) : null}
    </>
  )
}
