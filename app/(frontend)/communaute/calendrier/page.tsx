import { z } from 'zod'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { expandEvenementOccurrences, type EvenementOccurrence } from '@/lib/calendar/expand-rrule'
import { addMonths, startOfDay } from 'date-fns'
import type { Metadata } from 'next'
import dynamic from 'next/dynamic'
import { Suspense } from 'react'
import { CalendrierAgendaView } from '@/components/communaute/calendrier/agenda-view'
import { VueToggle } from '@/components/communaute/calendrier/vue-toggle'
import { OfflineBanner } from '@/components/communaute/calendrier/offline-banner'
import { buildPageMetadata } from '@/lib/seo/build-page-metadata'
import { buildBreadcrumb } from '@/lib/seo/schema/build-breadcrumb'
import { JsonLd } from '@/components/seo/json-ld'
import { getEnv } from '@/lib/env'

const CalendrierMoisView = dynamic(
  () => import('@/components/communaute/calendrier/mois-view').then((m) => m.CalendrierMoisView),
  {
    loading: () => (
      <div
        style={{
          height: 320,
          borderRadius: 'var(--r-3)',
          background: 'var(--c-neutral-100)',
        }}
      />
    ),
  },
)

export const runtime = 'edge'
export const revalidate = 900 // 15 min

const APP_URL = getEnv().NEXT_PUBLIC_SITE_URL

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: 'Calendrier — Paroisses de Nîmes Sud-Ouest',
    description:
      'Consultez le calendrier de notre ensemble paroissial : messes, événements, réunions.',
    canonical: '/communaute/calendrier',
    type: 'website',
    siteName: 'Paroisses de Nîmes Sud-Ouest',
    locale: 'fr_FR',
  })
}

const paroisseSchema = z
  .enum(['bethleem', 'notre-dame-des-enfants', 'caissargues', 'saint-pierre', 'saint-cesaire'])
  .optional()
  .catch(undefined)
const vueSchema = z.enum(['agenda', 'mois']).catch('agenda')

export default async function CalendrierPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams

  const pParoisse = Array.isArray(params.paroisse) ? params.paroisse[0] : params.paroisse
  const paroisse = paroisseSchema.parse(pParoisse)

  const pVue = Array.isArray(params.vue) ? params.vue[0] : params.vue
  const vue = vueSchema.parse(pVue)

  const pMois = Array.isArray(params.mois) ? params.mois[0] : params.mois
  const moisSchemaParam = z
    .string()
    .regex(/^\d{4}-\d{2}$/)
    .catch(() => {
      const d = new Date()
      return `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, '0')}`
    })
  const moisParam = moisSchemaParam.parse(pMois)

  const rangeStart = startOfDay(new Date())
  const rangeEnd = addMonths(rangeStart, 6)

  const payload = await getPayload()
  const { docs: evenements } = await payload.find({
    collection: 'evenements',
    where: {
      and: [
        { statut: { equals: 'published' } },
        { dateDebut: { greater_than_equal: rangeStart.toISOString() } },
        { dateDebut: { less_than_equal: rangeEnd.toISOString() } },
        ...(paroisse ? [{ 'paroisses.slug': { equals: paroisse } }] : []),
      ],
    },
    sort: 'dateDebut',
    limit: 200,
    depth: 1,
  })

  const allOccurrences: EvenementOccurrence[] = []
  for (const e of evenements) {
    allOccurrences.push(...expandEvenementOccurrences(e, rangeStart, rangeEnd))
  }
  allOccurrences.sort((a, b) => a.dateDebut.getTime() - b.dateDebut.getTime())

  let occurrencesToRender = allOccurrences

  if (vue === 'mois') {
    const [year, month] = moisParam.split('-').map(Number)
    const moisStart = new Date(year ?? new Date().getFullYear(), (month ?? 1) - 1, 1)
    const moisEnd = new Date(year ?? new Date().getFullYear(), month ?? 1, 0, 23, 59, 59)
    occurrencesToRender = allOccurrences.filter(
      (o) => o.dateDebut >= moisStart && o.dateDebut <= moisEnd,
    )
  }

  const breadcrumbLd = buildBreadcrumb([
    { name: 'Accueil', item: APP_URL },
    { name: 'Communauté', item: `${APP_URL}/communaute` },
    { name: 'Calendrier', item: `${APP_URL}/communaute/calendrier` },
  ])

  return (
    <>
      <JsonLd data={breadcrumbLd} />
      <OfflineBanner />

      {/* AppBar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '12px 16px 8px',
          minHeight: 52,
        }}
      >
        <h1
          style={{
            flex: 1,
            fontSize: 16,
            fontWeight: 600,
            color: 'var(--c-text)',
            margin: 0,
            lineHeight: 1.2,
          }}
        >
          Calendrier
        </h1>
        {/* Search icon */}
        <button
          aria-label="Rechercher"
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
            color: 'var(--c-text)',
          }}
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
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </button>
      </div>

      {/* Tab switcher pill */}
      <div style={{ display: 'flex', gap: 4, padding: '10px 16px 6px' }}>
        <Suspense
          fallback={
            <div
              style={{
                flex: 1,
                height: 40,
                borderRadius: 'var(--r-pill)',
                background: 'var(--c-neutral-100)',
              }}
            />
          }
        >
          <VueToggle />
        </Suspense>
      </div>

      {/* Main content */}
      <div style={{ paddingBottom: 90 }}>
        {vue === 'mois' ? (
          <CalendrierMoisView
            occurrences={occurrencesToRender}
            moisParam={moisParam}
            paroisse={paroisse}
          />
        ) : (
          <CalendrierAgendaView
            initialOccurrences={allOccurrences.slice(0, 20)}
            hasMore={allOccurrences.length > 20}
            paroisse={paroisse}
          />
        )}
      </div>
    </>
  )
}
