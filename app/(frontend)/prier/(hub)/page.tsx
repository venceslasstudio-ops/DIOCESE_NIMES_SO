import { type Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'

import { DateNav } from '@/components/prier/date-nav'
import { OfficeContent } from '@/components/prier/office-content'
import { OfficeTabs } from '@/components/prier/office-tabs'
import { PrierHero } from '@/components/prier/prier-hero'
import { PrierLectures } from '@/components/prier/prier-lectures'
import { PrierLecturesSkeleton } from '@/components/prier/prier-lectures-skeleton'
import { PrierPageTracker } from '@/components/prier/prier-page-tracker'
import { ReadingProgress } from '@/components/prier/reading-progress'
import { isOfficeName, type OfficeName } from '@/lib/aelf/types'

export const dynamic = 'force-dynamic'

export const revalidate = 3600

export const metadata: Metadata = {
  title: "Prier aujourd'hui — Nîmes Sud-Ouest",
  description:
    'Messe, laudes, vêpres et complies : les textes de la liturgie pour nourrir votre prière quotidienne.',
  alternates: {
    canonical: '/prier',
  },
}

// ─── Date helpers (Europe/Paris) ──────────────────────────────────────────────

function getParisTodayStr(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** Borne la navigation à ±366 jours autour d'aujourd'hui. */
function clampDate(dateStr: string, todayStr: string): string {
  const d = new Date(`${dateStr}T12:00:00`)
  if (Number.isNaN(d.getTime())) return todayStr
  const today = new Date(`${todayStr}T12:00:00`)
  const delta = Math.abs(d.getTime() - today.getTime())
  if (delta > 366 * 24 * 60 * 60 * 1000) return todayStr
  return dateStr
}

export default async function PrierPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const todayStr = getParisTodayStr()

  const rawDate = typeof params.date === 'string' ? params.date : todayStr
  const dateStr = DATE_RE.test(rawDate) ? clampDate(rawDate, todayStr) : todayStr
  const isToday = dateStr === todayStr
  const date = new Date(`${dateStr}T12:00:00`)

  const rawOffice = typeof params.office === 'string' ? params.office : null
  const office: OfficeName | null = rawOffice && isOfficeName(rawOffice) ? rawOffice : null

  return (
    <div className="prier-hub" style={{ paddingBottom: 90 }}>
      <ReadingProgress />
      <h1 className="sr-only">Prier</h1>

      {/* Hero + navigation : pleine largeur (les onglets d'office ne tiennent
          pas dans une colonne étroite). */}
      <PrierHero date={date} />
      <DateNav dateStr={dateStr} office={office} isToday={isToday} />
      <OfficeTabs dateStr={dateStr} office={office} isToday={isToday} />

      <div className="prier-grid">
        <div className="prier-area-aside">
          {/* Accès direct aux intentions — en zone haute : le CTA de bas de page
          reste, mais il était enfoui sous plusieurs écrans de lectures
          (audit personas, Marie-Jeanne). */}
          <div className="mx-4 mt-3">
            <Link
              href="/prier/intentions"
              className="flex min-h-[52px] items-center gap-3 rounded-2xl border border-[var(--c-border)] bg-[var(--c-surface)] px-4 py-3 no-underline shadow-[var(--sh-1)]"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                style={{ background: 'var(--c-or-soft, #f6efdd)', color: 'var(--c-or, #7a4d08)' }}
              >
                <CandleIcon />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-semibold text-[var(--c-text)]">
                  Confier une intention de prière
                </span>
                <span className="block text-[12.5px] text-[var(--c-text-secondary)]">
                  Elle sera portée par la communauté
                </span>
              </span>
              <span aria-hidden="true" className="font-bold text-[var(--c-primary)]">
                →
              </span>
            </Link>
          </div>
        </div>

        <div className="prier-area-main">
          {/* Textes — Suspense boundary (clé = date+office pour re-suspendre) */}
          <Suspense key={`${dateStr}:${office ?? 'messe'}`} fallback={<PrierLecturesSkeleton />}>
            {office ? (
              <OfficeContent office={office} dateStr={dateStr} />
            ) : (
              <PrierLectures dateStr={dateStr} />
            )}
          </Suspense>

          {/* CTA — Confier une intention. Masqué en desktop : le CTA sticky de la
          colonne latérale reste visible, celui-ci ferait doublon. */}
          <div className="px-4 pt-4 pb-6 lg:hidden">
            <Link
              href="/prier/intentions"
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-[var(--c-border-strong)] bg-transparent text-[14px] font-semibold text-[var(--c-secondary)] no-underline"
            >
              <CandleIcon />
              Confier une intention
            </Link>
          </div>
        </div>
      </div>

      <PrierPageTracker date={dateStr} />
    </div>
  )
}

// Inline candle SVG to avoid client-side import of the full icon set
function CandleIcon() {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
      aria-hidden="true"
    >
      <path d="M12 2c-.8 1.5-2 2.5-2 4a2 2 0 0 0 4 0c0-1.5-1.2-2.5-2-4z" />
      <rect x="9" y="9" width="6" height="11" rx="1" />
      <path d="M9 14h6" />
    </svg>
  )
}
