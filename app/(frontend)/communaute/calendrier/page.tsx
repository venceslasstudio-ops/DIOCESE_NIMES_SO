import { z } from 'zod'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { expandEvenementOccurrences, type EvenementOccurrence } from '@/lib/calendar/expand-rrule'
import { addMonths, startOfDay } from 'date-fns'
import type { Metadata } from 'next'
import { CalendrierAgendaView } from '@/components/communaute/calendrier/agenda-view'
import { CalendrierMoisView } from '@/components/communaute/calendrier/mois-view'
import { ParishSelector } from '@/components/parish-selector/parish-selector'
import { VueToggle } from '@/components/communaute/calendrier/vue-toggle'
import { OfflineBanner } from '@/components/communaute/calendrier/offline-banner'
import { Suspense } from 'react'

export const runtime = 'edge'
export const revalidate = 900 // 15 min

export function generateMetadata(): Metadata {
  return {
    title: 'Calendrier — Paroisses de Nîmes Sud-Ouest',
    description: 'Consultez le calendrier de notre ensemble paroissial : messes, événements, réunions.',
    alternates: {
      canonical: '/communaute/calendrier',
    },
    openGraph: {
      title: 'Calendrier — Paroisses de Nîmes Sud-Ouest',
      description: 'Consultez le calendrier de notre ensemble paroissial : messes, événements, réunions.',
      url: '/communaute/calendrier',
      siteName: 'Paroisses de Nîmes Sud-Ouest',
      type: 'website',
    },
  }
}

const paroisseSchema = z
  .enum(['bethleem', 'notre-dame-des-enfants', 'caissargues', 'saint-pierre', 'saint-cesaire'])
  .optional()
  .catch(undefined)
const vueSchema = z.enum(['agenda', 'mois']).catch('agenda')

export default async function CalendrierPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams
  
  const pParoisse = Array.isArray(params.paroisse) ? params.paroisse[0] : params.paroisse
  const paroisse = paroisseSchema.parse(pParoisse)
  
  const pVue = Array.isArray(params.vue) ? params.vue[0] : params.vue
  const vue = vueSchema.parse(pVue)
  
  const pMois = Array.isArray(params.mois) ? params.mois[0] : params.mois
  const moisSchemaParam = z.string().regex(/^\d{4}-\d{2}$/).catch(() => {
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
    allOccurrences.push(...expandEvenementOccurrences(e as unknown as any, rangeStart, rangeEnd))
  }
  allOccurrences.sort((a, b) => a.dateDebut.getTime() - b.dateDebut.getTime())

  let occurrencesToRender = allOccurrences

  if (vue === 'mois') {
    const [year, month] = moisParam.split('-').map(Number)
    const moisStart = new Date(year ?? new Date().getFullYear(), (month ?? 1) - 1, 1)
    const moisEnd = new Date(year ?? new Date().getFullYear(), (month ?? 1), 0, 23, 59, 59)
    occurrencesToRender = allOccurrences.filter(
      (o) => o.dateDebut >= moisStart && o.dateDebut <= moisEnd,
    )
  }

  return (
    <>
      <OfflineBanner />
      <div className="container py-8 max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-4 font-serif text-foreground">Calendrier</h1>
          <p className="text-muted-foreground">Retrouvez tous les événements de nos paroisses.</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-card p-4 rounded-xl border border-border/50 shadow-sm">
          <div className="w-full sm:w-auto overflow-hidden">
            <ParishSelector />
          </div>
          <Suspense fallback={<div className="h-10 w-[160px] bg-muted animate-pulse rounded-md" />}>
            <VueToggle />
          </Suspense>
        </div>

        <div className="mt-8">
          {vue === 'mois' ? (
            <CalendrierMoisView occurrences={occurrencesToRender} moisParam={moisParam} paroisse={paroisse} />
          ) : (
            <CalendrierAgendaView
              initialOccurrences={allOccurrences.slice(0, 20)}
              hasMore={allOccurrences.length > 20}
              paroisse={paroisse}
            />
          )}
        </div>
      </div>
    </>
  )
}
