import { Suspense } from 'react'
import { type Metadata } from 'next'
import Link from 'next/link'
import { Logo } from '@/components/design-system/primitives'
import { PrierHero } from '@/components/prier/prier-hero'
import { PrierLectures } from '@/components/prier/prier-lectures'
import { PrierLecturesSkeleton } from '@/components/prier/prier-lectures-skeleton'
import { PrierPageTracker } from '@/components/prier/prier-page-tracker'

export const dynamic = 'force-dynamic'

export const revalidate = 3600

export const metadata: Metadata = {
  title: "Prier aujourd'hui — Nîmes Sud-Ouest",
  description:
    'Textes du jour, saint du jour et couleur liturgique pour nourrir votre prière quotidienne.',
  alternates: {
    canonical: '/prier',
  },
}

// ─── Derive today's date in Europe/Paris ─────────────────────────────────────
function getParisToday(): { date: Date; dateStr: string } {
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
  const date = new Date(Number(year), Number(month) - 1, Number(day))
  const dateStr = `${year}-${month}-${day}`
  return { date, dateStr }
}

export default function PrierPage() {
  const { date, dateStr } = getParisToday()

  return (
    <div style={{ paddingBottom: 90 }}>
      <h1 className="sr-only">Prier</h1>
      {/* Header (Logo + section label) — mirrors mockup ScreenPrier */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '4px 16px 4px',
        }}
      >
        <Logo size={28} />
        <div
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 16,
            fontWeight: 500,
            letterSpacing: '-0.02em',
            color: 'var(--c-text)',
          }}
        >
          Prier
        </div>
      </div>
      {/* Hero — date + liturgical season */}
      <PrierHero date={date} />

      {/* Lectures (saint + readings) — Suspense boundary */}
      <Suspense fallback={<PrierLecturesSkeleton />}>
        <PrierLectures date={date} dateStr={dateStr} />
      </Suspense>

      {/* CTA — Confier une intention */}
      <div style={{ padding: '16px 16px 24px' }}>
        <Link
          href="/prier/intentions"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            width: '100%',
            padding: '12px 20px',
            minHeight: 44,
            borderRadius: 'var(--r-pill)',
            border: '1px solid var(--c-border-strong)',
            background: 'transparent',
            fontFamily: 'var(--ff-ui)',
            fontSize: 14,
            fontWeight: 600,
            color: 'var(--c-secondary)',
            textDecoration: 'none',
            cursor: 'pointer',
            lineHeight: 1,
          }}
        >
          <CandleIcon />
          Confier une intention
        </Link>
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
