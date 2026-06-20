import { FadeGroup, FadeItem } from '@/components/effects'
import { getLecturesDuJour } from '@/lib/aelf/get-lectures'
import { sanitizeAelfHtml, sanitizeAelfInline } from '@/lib/aelf/sanitize'
import type { AelfInformations, AelfLecture } from '@/lib/aelf/types'

// ─── Sub-components (all server) ─────────────────────────────────────────────

function SectionHead({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between px-4 pt-5 pb-2">
      <p className="micro m-0">{children}</p>
      {right}
    </div>
  )
}

function SaintCard({ nom, description }: { nom: string; description?: string }) {
  return (
    <div className="px-4">
      <div className="flex items-center gap-3 rounded-[14px] border border-[var(--c-border)] bg-[var(--c-surface)] p-3.5">
        <div
          className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-[var(--c-sage-soft)] text-[var(--c-sage)]"
          aria-hidden="true"
        >
          <StarIcon />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display m-0 text-[17px] font-medium text-[var(--c-text)]">{nom}</p>
          {description ? (
            <p className="mt-0.5 mb-0 text-[12.5px] text-[var(--c-text-muted)]">{description}</p>
          ) : null}
        </div>
      </div>
    </div>
  )
}

/** Ligne de contexte liturgique : semaine · année férial · degré */
function LiturgieMeta({ informations }: { informations: AelfInformations }) {
  const bits = [
    informations.semaine,
    informations.annee ? `Année ${informations.annee.toLowerCase()}` : null,
    informations.degre,
  ].filter(Boolean)
  if (bits.length === 0) return null
  return (
    <p className="mx-4 mt-2 mb-0 text-[12.5px] leading-relaxed text-[var(--c-text-muted)]">
      {bits.join(' · ')}
    </p>
  )
}

function LectureCard({ lecture }: { lecture: AelfLecture }) {
  const t = lecture.type.toLowerCase()
  const isPsalm = t.includes('psaume') || t.includes('cantique')
  const isEvangile = t.includes('vangile')
  const label = formatLectureLabel(lecture.type)

  return (
    <article
      className="mb-2.5 rounded-[14px] border border-[var(--c-border)] p-4"
      style={{
        background: isEvangile
          ? 'linear-gradient(180deg, var(--c-primary-soft) 0%, var(--c-surface) 55%)'
          : 'var(--c-surface)',
      }}
    >
      <p className="m-0 text-[10.5px] font-semibold tracking-[0.12em] text-[var(--c-secondary)] uppercase">
        {label}
      </p>

      {lecture.titre ? (
        <h4 className="font-display mt-1 mb-0 text-[17px] leading-snug font-medium text-[var(--c-text)]">
          {lecture.titre}
        </h4>
      ) : null}

      {lecture.ref ? (
        <p className="mt-0.5 mb-0 text-[11.5px] text-[var(--c-text-muted)]">{lecture.ref}</p>
      ) : null}

      {isPsalm && lecture.refrain_psalmique ? (
        <p className="lecture-antienne mt-3 mb-0">
          {'R/ '}
          <span
            dangerouslySetInnerHTML={{ __html: sanitizeAelfInline(lecture.refrain_psalmique) }}
          />
        </p>
      ) : null}

      <div
        className="lecture-prose mt-3"
        dangerouslySetInnerHTML={{ __html: sanitizeAelfHtml(lecture.contenu) }}
      />
    </article>
  )
}

function formatLectureLabel(type: string): string {
  const t = type.toLowerCase()
  if (t === 'lecture_1') return 'Première lecture'
  if (t === 'lecture_2') return 'Deuxième lecture'
  if (t === 'lecture_3') return 'Troisième lecture'
  if (t === 'psaume') return 'Psaume'
  if (t === 'cantique') return 'Cantique'
  if (t === 'evangile') return 'Évangile'
  if (t === 'sequence') return 'Séquence'
  return type.charAt(0).toUpperCase() + type.slice(1).replace(/_/g, ' ')
}

/** État dégradé premium — plus d'iframe aelf.org (décision 2026-06-10). */
export function LecturesIndisponibles({ dateStr }: { dateStr: string }) {
  return (
    <div className="px-4 py-6">
      <div className="rounded-[20px] border border-[var(--c-border)] bg-[var(--c-surface)] px-6 py-10 text-center">
        <p
          aria-hidden="true"
          className="font-display m-0 text-[34px] leading-none text-[var(--c-tertiary,#f5a345)] opacity-60"
        >
          ✠
        </p>
        <h3 className="font-display mt-4 mb-0 text-[22px] font-medium text-[var(--c-text)] italic">
          Les textes ne nous parviennent pas
        </h3>
        <p className="mx-auto mt-2 mb-0 max-w-[34ch] text-[14px] leading-relaxed text-[var(--c-text-muted)]">
          Le service des lectures est momentanément indisponible. Réessayez dans un instant, ou
          lisez directement sur le site de l&apos;AELF.
        </p>
        <a
          href={`https://www.aelf.org/${dateStr}/romain/messe`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--c-border-strong)] px-5 text-[13.5px] font-semibold text-[var(--c-secondary)] no-underline"
        >
          Lire sur aelf.org
        </a>
      </div>
    </div>
  )
}

// ─── Main async server component ─────────────────────────────────────────────

export async function PrierLectures({ dateStr }: { dateStr: string }) {
  const data = await getLecturesDuJour(dateStr)

  if (data === null) {
    return <LecturesIndisponibles dateStr={dateStr} />
  }

  const { informations, messes } = data

  const saintNom = informations.jour_liturgique_nom ?? informations.fete ?? 'Saint du jour'
  const saintDescription =
    informations.fete && informations.fete !== saintNom ? informations.fete : undefined

  const messesAvecLectures = messes.filter((m) => m.lectures.length > 0)

  return (
    <>
      <SectionHead>Ce jour</SectionHead>
      <SaintCard nom={saintNom} description={saintDescription} />
      <LiturgieMeta informations={informations} />

      {messesAvecLectures.length === 0 ? (
        <LecturesIndisponibles dateStr={dateStr} />
      ) : (
        messesAvecLectures.map((messe, mi) => (
          <section key={messe.nom || mi}>
            <div className="flex items-baseline justify-between gap-3 px-4 pt-6 pb-2">
              <h3 className="font-display m-0 text-[22px] font-medium tracking-[-0.015em] text-[var(--c-text)]">
                {messesAvecLectures.length > 1 && messe.nom ? messe.nom : 'Lectures du jour'}
              </h3>
              {mi === 0 ? (
                <a
                  href={`https://www.aelf.org/${dateStr}/romain/messe`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[12px] font-medium whitespace-nowrap text-[var(--c-secondary)] no-underline"
                  aria-label="Écouter les lectures sur AELF"
                >
                  <HeadphonesIcon />
                  Écouter
                </a>
              ) : null}
            </div>
            <FadeGroup className="px-4">
              {messe.lectures.map((lecture, index) => (
                <FadeItem key={`${lecture.type}-${index}`}>
                  <LectureCard lecture={lecture} />
                </FadeItem>
              ))}
            </FadeGroup>
          </section>
        ))
      )}
    </>
  )
}

// ─── Icon helpers ─────────────────────────────────────────────────────────────

function StarIcon() {
  return (
    <svg
      width={28}
      height={28}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3l2.5 6 6.5.5-5 4.5 1.5 6.5L12 17l-5.5 3.5L8 14 3 9.5 9.5 9z" />
    </svg>
  )
}

function HeadphonesIcon() {
  return (
    <svg
      width={13}
      height={13}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 14v3a2 2 0 0 0 2 2h2v-7H6a2 2 0 0 0-2 2zM20 14v3a2 2 0 0 1-2 2h-2v-7h2a2 2 0 0 1 2 2zM4 14a8 8 0 0 1 16 0" />
    </svg>
  )
}
