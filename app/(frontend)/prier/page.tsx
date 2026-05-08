import { type Metadata } from 'next'
import sanitizeHtml from 'sanitize-html'
import { AelfClient } from '@/lib/aelf/client'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { CouleurLiturgiqueBadge } from '@/components/prier/couleur-badge'
import { PrierPageTracker } from '@/components/prier/prier-page-tracker'
import { CalendarIcon } from 'lucide-react'
import { CalendrierLiturgique } from '@/components/prier/calendrier-liturgique'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: "Prier aujourd'hui — Nîmes Sud-Ouest",
  description:
    'Textes du jour, saint du jour et couleur liturgique pour nourrir votre prière quotidienne.',
}

export default async function PrierPage() {
  const aelfClient = new AelfClient()

  // Utilisation du fuseau horaire de Paris pour éviter les décalages de date sur le serveur UTC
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

  const data = await aelfClient.getLecturesDuJour(todayStr)

  if ('fallbackIframeUrl' in data) {
    return (
      <main className="relative container mx-auto min-h-screen max-w-4xl px-4 py-12">
        <header className="mb-10 flex flex-col items-center text-center">
          <div className="mb-3 inline-flex items-center justify-center space-x-2 text-sm font-medium text-neutral-500 dark:text-neutral-400">
            <CalendarIcon className="h-4 w-4" />
            <span className="capitalize">{formattedDateStr}</span>
          </div>

          <div className="mb-6 w-full max-w-md">
            <CalendrierLiturgique date={todayDate} />
          </div>

          <h1 className="text-primary mb-6 text-3xl font-bold md:text-5xl dark:text-neutral-100">
            Prier aujourd&apos;hui
          </h1>
        </header>

        <div className="aspect-[4/5] w-full overflow-hidden rounded-xl border border-neutral-200 shadow-sm md:aspect-video dark:border-neutral-800">
          <iframe
            src={data.fallbackIframeUrl}
            className="h-full w-full"
            title="Lectures du jour AELF"
            sandbox="allow-scripts allow-same-origin"
          />
        </div>
        <PrierPageTracker date={todayStr} />
      </main>
    )
  }

  const response = data
  const { informations, messes } = response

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
          Lectures du jour
        </h1>

        <div className="mx-auto inline-flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-neutral-200 bg-white/60 px-5 py-3 shadow-sm backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-900/60">
          {informations.jour_liturgique_nom ? (
            <span className="font-medium text-neutral-800 dark:text-neutral-200">
              {informations.jour_liturgique_nom}
            </span>
          ) : null}

          {informations.fete ? (
            <>
              <span className="hidden text-neutral-300 sm:inline dark:text-neutral-700">•</span>
              <span className="text-neutral-600 dark:text-neutral-400">{informations.fete}</span>
            </>
          ) : null}

          {informations.couleur ? (
            <CouleurLiturgiqueBadge couleur={informations.couleur} className="ml-2" />
          ) : null}
        </div>
      </header>

      <div className="space-y-16">
        {messes.map((messe, mIndex) => (
          <section key={mIndex} className="space-y-10">
            {messes.length > 1 ? (
              <h2 className="border-b border-neutral-200 pb-4 text-center text-2xl font-semibold text-neutral-800 dark:border-neutral-800 dark:text-neutral-200">
                {messe.nom}
              </h2>
            ) : null}

            <div className="space-y-12">
              {messe.lectures.map((lecture, lIndex) => (
                <article
                  key={lIndex}
                  className="rounded-3xl border border-neutral-200/50 bg-white/80 p-6 shadow-sm backdrop-blur-sm md:p-10 dark:border-neutral-800/50 dark:bg-[#1C211D]/80"
                >
                  <header className="mx-auto mb-6 max-w-prose">
                    <span className="text-primary dark:text-primary/80 mb-3 block text-xs font-bold tracking-widest uppercase">
                      {lecture.type}
                    </span>
                    <h3 className="mb-2 text-2xl font-bold text-neutral-900 md:text-3xl dark:text-neutral-100">
                      {lecture.titre}
                    </h3>
                    {lecture.ref ? (
                      <p className="text-sm text-neutral-500 italic dark:text-neutral-400">
                        {lecture.ref}
                      </p>
                    ) : null}
                  </header>

                  <div
                    className="mx-auto max-w-prose text-[18px] leading-relaxed text-neutral-800 dark:text-neutral-300 [&>p]:mb-4"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeHtml(lecture.contenu, {
                        allowedTags: [
                          'b',
                          'i',
                          'em',
                          'strong',
                          'a',
                          'p',
                          'br',
                          'span',
                          'div',
                          'h3',
                          'h4',
                        ],
                        allowedAttributes: { a: ['href', 'target', 'rel'] },
                      }),
                    }}
                  />
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>

      <PrierPageTracker date={todayStr} />
    </main>
  )
}
