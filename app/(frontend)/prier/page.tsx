import { Suspense } from 'react'
import { type Metadata } from 'next'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { CalendarIcon } from 'lucide-react'
import { CalendrierLiturgique } from '@/components/prier/calendrier-liturgique'
import { PrierPageTracker } from '@/components/prier/prier-page-tracker'
import { AelfContent } from '@/components/prier/aelf-content'
import { AelfContentSkeleton } from '@/components/prier/aelf-content-skeleton'

export const revalidate = 3600

export const metadata: Metadata = {
  title: "Prier aujourd'hui — Nîmes Sud-Ouest",
  description:
    'Textes du jour, saint du jour et couleur liturgique pour nourrir votre prière quotidienne.',
}

export default function PrierPage() {
  // Fuseau horaire de Paris pour éviter les décalages de date sur serveur UTC
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const parts = formatter.formatToParts(new Date())
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026'
  const month = parts.find((p) => p.type === 'month')?.value ?? '01'
  const day = parts.find((p) => p.type === 'day')?.value ?? '01'
  const todayDate = new Date(Number(year), Number(month) - 1, Number(day))

  const todayStr = format(todayDate, 'yyyy-MM-dd')
  const formattedDateStr = format(todayDate, 'EEEE d MMMM yyyy', { locale: fr })

  return (
    <main className="relative container mx-auto mt-16 min-h-[calc(100vh-4rem)] max-w-4xl px-4 py-8 md:py-12">
      <header className="mb-12 flex flex-col items-center text-center">
        <div className="mb-4 inline-flex items-center justify-center space-x-2 text-sm font-medium text-neutral-500 dark:text-neutral-400">
          <CalendarIcon className="h-4 w-4" />
          <span className="capitalize">{formattedDateStr}</span>
        </div>

        <div className="mb-8 w-full max-w-md">
          <CalendrierLiturgique date={todayDate} />
        </div>

        <h1 className="mb-6 text-4xl font-bold text-neutral-900 md:text-5xl dark:text-neutral-100">
          Prier aujourd&apos;hui
        </h1>
      </header>

      <Suspense fallback={<AelfContentSkeleton />}>
        <AelfContent date={todayStr} />
      </Suspense>

      <PrierPageTracker date={todayStr} />
    </main>
  )
}
