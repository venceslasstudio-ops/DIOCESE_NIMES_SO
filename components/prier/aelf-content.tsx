import sanitizeHtml from 'sanitize-html'
import { AelfClient } from '@/lib/aelf/client'
import { CouleurLiturgiqueBadge } from '@/components/prier/couleur-badge'

const ALLOWED_TAGS = ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'span', 'div', 'h3', 'h4'] as const
const ALLOWED_ATTRS = { a: ['href', 'target', 'rel'] }

export async function AelfContent({ date }: { date: string }) {
  const aelfClient = new AelfClient()
  const data = await aelfClient.getLecturesDuJour(date)

  if ('fallbackIframeUrl' in data) {
    return (
      <div className="aspect-[4/5] w-full overflow-hidden rounded-xl border border-neutral-200 shadow-sm md:aspect-video dark:border-neutral-800">
        <iframe
          src={data.fallbackIframeUrl}
          className="h-full w-full"
          title="Lectures du jour AELF"
          sandbox="allow-scripts allow-same-origin"
        />
      </div>
    )
  }

  const { informations, messes } = data

  return (
    <>
      <div className="mb-12 flex flex-col items-center">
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
      </div>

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
                        allowedTags: [...ALLOWED_TAGS],
                        allowedAttributes: ALLOWED_ATTRS,
                      }),
                    }}
                  />
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}
