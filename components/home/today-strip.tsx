import Link from 'next/link'
import { AelfClient } from '../../lib/aelf/client'
import { format } from 'date-fns'

const aelfClient = new AelfClient()

interface AelfLecture {
  contenu?: string
}
interface AelfMesse {
  lectures?: AelfLecture[]
}

interface TodayLiturgicalStripProps {
  intention: { texte: string; anonyme?: boolean | null; prenom?: string | null } | null
}

export async function TodayLiturgicalStrip({ intention }: TodayLiturgicalStripProps) {
  const today = format(new Date(), 'yyyy-MM-dd')
  const aelfData = await aelfClient.getLecturesDuJour(today).catch(() => null)

  const informations = aelfData && 'informations' in aelfData ? aelfData.informations : null
  const messes: AelfMesse[] =
    aelfData && 'messes' in aelfData && Array.isArray(aelfData.messes) ? aelfData.messes : []
  const firstLecture = messes[0]?.lectures?.[0]

  const liturgicalColor = informations?.couleur ?? null
  const saint = informations?.fete ?? informations?.jour_liturgique_nom ?? null

  return (
    <section
      aria-label="Aujourd'hui"
      className="mx-auto flex h-auto min-h-[120px] max-w-6xl items-stretch gap-4 overflow-x-auto px-4 py-4 md:grid md:h-32 md:grid-cols-3 md:gap-4 md:overflow-visible"
    >
      {/* Intention du jour */}
      <div className="border-border bg-card flex min-w-[260px] flex-1 flex-col justify-center rounded-xl border p-4 md:min-w-0">
        <h2 className="mb-2 text-xs font-semibold tracking-wider text-[var(--color-text-primary)]/60 uppercase">
          Intention du jour
        </h2>
        {intention ? (
          <>
            <blockquote className="line-clamp-3 text-sm font-medium text-[var(--color-text-primary)] italic">
              &quot;{intention.texte}&quot;
            </blockquote>
            <p className="mt-1 text-xs text-[var(--color-text-primary)]/60">
              — {intention.anonyme || !intention.prenom ? 'Anonyme' : intention.prenom}
            </p>
          </>
        ) : (
          <p className="text-sm text-[var(--color-text-primary)]/60">
            Aucune intention aujourd&apos;hui.
          </p>
        )}
      </div>

      {/* Saint + couleur */}
      <div className="border-border bg-card flex min-w-[260px] flex-1 flex-col justify-center rounded-xl border p-4 md:min-w-0">
        <h2 className="mb-2 text-xs font-semibold tracking-wider text-[var(--color-text-primary)]/60 uppercase">
          Saint du jour
        </h2>
        <div className="flex items-center gap-3">
          {liturgicalColor ? (
            <span
              className="inline-block h-3 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: liturgicalColor }}
              aria-hidden="true"
            />
          ) : null}
          <p className="text-sm font-medium text-[var(--color-text-primary)]">
            {saint ?? 'Informations liturgiques indisponibles'}
          </p>
        </div>
      </div>

      {/* Lectures du jour */}
      <div className="border-border bg-card flex min-w-[260px] flex-1 flex-col justify-center rounded-xl border p-4 md:min-w-0">
        <h2 className="mb-2 text-xs font-semibold tracking-wider text-[var(--color-text-primary)]/60 uppercase">
          Lectures du jour
        </h2>
        {firstLecture ? (
          <>
            <p className="line-clamp-2 text-sm text-[var(--color-text-primary)]/80">
              {firstLecture.contenu?.slice(0, 120) ?? ''}…
            </p>
            <Link
              href="/prier"
              className="text-primary mt-2 inline-flex items-center gap-1 text-xs font-medium underline-offset-2 hover:underline"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
              </svg>
              Voir les lectures
            </Link>
          </>
        ) : (
          <Link
            href="/prier"
            className="text-primary inline-flex items-center gap-1 text-sm font-medium underline-offset-2 hover:underline"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
            Voir les lectures du jour
          </Link>
        )}
      </div>
    </section>
  )
}
