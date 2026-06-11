import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { headers } from 'next/headers'

import { getEnv } from '../../lib/env'
import { getCurrentUser } from '../../lib/auth/getCurrentUser'
import { getAllParoisses } from '../../lib/payload/getParoisses'
import { getSetting } from '../../lib/payload/getSettings'
import { getBranding } from '../../lib/payload/getBranding'
// getHomeFeed retiré : la section "Annonces récentes" a quitté le home
// (redondante avec /annonces standalone). Les données du feed sont fetchées
// uniquement depuis /annonces désormais.
import { getIntentionDuJour } from '../../lib/prier/getIntentionDuJour'
import { getNextMass } from '../../lib/horaires/get-next-mass'
import { logger } from '../../lib/logger'
import { buildPageMetadata } from '../../lib/seo/build-page-metadata'
import { buildOrganization } from '../../lib/seo/schema/build-organization'
import { buildWebsite } from '../../lib/seo/schema/build-website'
import { JsonLd } from '../../components/seo/json-ld'

import { FadeIn } from '../../components/effects'
import { HomeHero } from '../../components/home/home-hero'
import { TodayLiturgicalStrip } from '../../components/home/today-strip'
import { VieParoisseSectionGuarded } from '../../components/home/vie-paroisse-section-guarded'
import { SiteFooter } from '../../components/footer/site-footer'
import { NotifBanner } from '../../components/home/notif-banner'
import { SigninBanner } from '../../components/home/signin-banner'
import { WelcomeToast } from '../../components/home/welcome-toast'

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

  // Détection iOS côté serveur pour le CTA itinéraire (Apple Maps)
  const userAgent = (await headers()).get('user-agent') ?? ''
  const isIOS = /iPad|iPhone|iPod/.test(userAgent)

  const [intention, initialNextMass] = await Promise.all([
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
  logger.debug({ userId: user?.id, paroisseSlug, durationMs }, 'home.render')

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

      {/* ── Contenu borné (DESIGN.md : Content width Bounded) ── */}
      <div style={{ maxWidth: 760, marginInline: 'auto', width: '100%' }}>
        {/* Note: ParishBar is rendered globally by layout via ParishSelector (mode="default" returns null on "/"
          and mode="hero" is only used within HomeHero in old implementation).
          The sticky parish bar on home is provided by the ParishSelector rendered by layout.tsx at top level. */}

        {/* ── Header « Bonjour » large-title (direction A) ── */}
        <header style={{ padding: '14px 20px 10px' }}>
          <p
            style={{
              fontSize: 13,
              fontWeight: 500,
              color: 'var(--c-text-muted)',
              margin: 0,
              textTransform: 'capitalize',
            }}
          >
            {new Date().toLocaleDateString('fr-FR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              timeZone: 'Europe/Paris',
            })}
          </p>
          <h1
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              color: 'var(--c-text)',
              margin: '2px 0 0',
            }}
          >
            Bonjour
          </h1>
        </header>

        {/* ── HomeHero — entrée douce (scale) au chargement ── */}
        {paroisse ? (
          <FadeIn variant="scale">
            <HomeHero paroisse={paroisse} initialNextMass={initialNextMass} isIOS={isIOS} />
          </FadeIn>
        ) : null}

        {/* ── Today strip ── */}
        <Suspense fallback={<div style={{ height: 8 }} aria-hidden="true" />}>
          <FadeIn delay={0.08}>
            <TodayLiturgicalStrip intention={intention} />
          </FadeIn>
        </Suspense>

        {/* ── Moments de vie — entrée visible sans scroll profond (parcours deuil) ── */}
        <div style={{ padding: '18px 16px 0' }}>
          <Link
            href="/demarches"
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
                Un baptême, un mariage, un décès&nbsp;?
              </div>
              <div style={{ fontSize: 13.5, color: 'var(--c-text-secondary)', marginTop: 2 }}>
                Toutes les démarches, et un prêtre joignable 24 h/24.
              </div>
            </div>
            <span aria-hidden="true" style={{ color: 'var(--c-primary)', fontWeight: 700 }}>
              →
            </span>
          </Link>
        </div>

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
            <h2
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 20,
                fontWeight: 600,
                letterSpacing: '-0.02em',
                color: 'var(--c-text)',
                margin: 0,
              }}
            >
              Vie de la paroisse
            </h2>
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

        {/* Annonces récentes — section retirée du home : redondante avec
          /annonces (feed global) qui existe en standalone. Le home reste
          un résumé éditorial du jour ; la liste paginée vit ailleurs.
          Suppression validée par FINDINGS-v2 §P0.5 + agent 1. */}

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
      </div>

      <SiteFooter />

      {user?.id && paroisse ? (
        <WelcomeToast userId={String(user.id)} paroisseName={paroisse.nom} />
      ) : null}
    </>
  )
}
