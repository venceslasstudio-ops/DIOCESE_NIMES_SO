'use client'

import { useRouter } from 'next/navigation'
import { useRef } from 'react'

/**
 * Navigation par date de la section Prier : hier / sélecteur natif / demain.
 * Conserve l'office actif dans l'URL. Bornée à ±1 an (l'API AELF ne publie
 * pas au-delà de manière fiable).
 */
export function DateNav({
  dateStr,
  office,
  isToday,
}: {
  dateStr: string
  office: string | null
  isToday: boolean
}) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)

  const navigate = (next: string) => {
    const params = new URLSearchParams()
    if (!isTodayStr(next)) params.set('date', next)
    if (office) params.set('office', office)
    const qs = params.toString()
    router.push(`/prier${qs ? `?${qs}` : ''}`)
  }

  const shift = (days: number) => {
    const d = new Date(`${dateStr}T12:00:00`)
    d.setDate(d.getDate() + days)
    navigate(toDateStr(d))
  }

  const label = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'Europe/Paris',
  }).format(new Date(`${dateStr}T12:00:00`))

  return (
    <div className="mx-4 mb-1 flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={() => {
          shift(-1)
        }}
        aria-label="Jour précédent"
        className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--c-border)] bg-[var(--c-surface)] text-[var(--c-text-secondary)]"
      >
        <Chevron direction="left" />
      </button>

      <div className="relative flex min-w-0 flex-col items-center">
        <button
          type="button"
          onClick={() => {
            inputRef.current?.showPicker()
          }}
          className="rounded-[10px] px-3 py-1.5 text-[14px] font-medium text-[var(--c-text)] capitalize"
          aria-label={`Choisir une date — actuellement ${label}`}
        >
          {label}
        </button>
        {!isToday ? (
          <button
            type="button"
            onClick={() => {
              navigate(todayStr())
            }}
            className="text-[11.5px] font-medium text-[var(--c-primary)] underline underline-offset-2"
          >
            Revenir à aujourd&apos;hui
          </button>
        ) : null}
        <input
          ref={inputRef}
          type="date"
          value={dateStr}
          onChange={(e) => {
            if (e.target.value) navigate(e.target.value)
          }}
          className="pointer-events-none absolute inset-0 opacity-0"
          aria-hidden="true"
          tabIndex={-1}
        />
      </div>

      <button
        type="button"
        onClick={() => {
          shift(1)
        }}
        aria-label="Jour suivant"
        className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--c-border)] bg-[var(--c-surface)] text-[var(--c-text-secondary)]"
      >
        <Chevron direction="right" />
      </button>
    </div>
  )
}

function toDateStr(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function todayStr(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
  return parts
}

function isTodayStr(dateStr: string): boolean {
  return dateStr === todayStr()
}

function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ transform: direction === 'left' ? 'rotate(180deg)' : undefined }}
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  )
}
