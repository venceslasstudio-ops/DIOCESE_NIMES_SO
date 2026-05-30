'use client'

import { useState, useMemo } from 'react'
import { format, addMonths, subMonths } from 'date-fns'
import { fr } from 'date-fns/locale'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { buildMonthGrid } from '@/lib/calendar/build-month-grid'
import { EmptyCalendrier } from './empty-calendrier'
import type { EvenementOccurrence } from '@/lib/calendar/expand-rrule'

export interface CalendrierMoisViewProps {
  occurrences: EvenementOccurrence[]
  moisParam: string
  paroisse?: string
}

const JOURS_COURTS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

const PAROISSE_COLOR: Record<string, string> = {
  bethleem: 'var(--p-bethleem)',
  'notre-dame-des-enfants': 'var(--p-nde)',
  caissargues: 'var(--p-caissargues)',
  'saint-pierre': 'var(--p-stpierre)',
  'saint-cesaire': 'var(--p-stcesaire)',
}

function getParoisseColor(paroisses: string[]): string {
  if (!paroisses.length) return 'var(--c-secondary)'
  const first = paroisses[0]
  return first ? (PAROISSE_COLOR[first] ?? 'var(--c-secondary)') : 'var(--c-secondary)'
}

interface EventRowCompactProps {
  slug?: string
  id: string
  heure: string
  titre: string
  lieu?: string
  cat: string
  col: string
  special?: string
}

function EventRowCompact({
  slug,
  id,
  heure,
  titre,
  lieu,
  cat,
  col,
  special,
}: EventRowCompactProps) {
  return (
    <Link
      href={`/communaute/calendrier/${slug ?? id}`}
      style={{
        display: 'flex',
        gap: 12,
        padding: '10px 0',
        borderBottom: '1px solid var(--c-divider)',
        textDecoration: 'none',
        color: 'inherit',
      }}
    >
      {/* Heure block with leading parish dot — replaces 3px side-tab bar */}
      <div
        style={{
          width: 58,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'flex-start',
          gap: 8,
          paddingTop: 3,
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: col,
            flexShrink: 0,
            marginTop: 5,
          }}
        />
        <span
          style={{
            fontFamily: 'var(--ff-mono)',
            fontSize: 13,
            fontWeight: 500,
            color: 'var(--c-text)',
            letterSpacing: '-0.01em',
          }}
        >
          {heure}
        </span>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 15.5,
            fontWeight: 500,
            lineHeight: 1.25,
            letterSpacing: '-0.01em',
            color: 'var(--c-text)',
          }}
        >
          {titre}
        </div>
        {lieu ? (
          <div
            style={{
              display: 'flex',
              gap: 6,
              marginTop: 4,
              fontSize: 11.5,
              color: 'var(--c-text-muted)',
              alignItems: 'center',
            }}
          >
            <svg
              width={11}
              height={11}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 21s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z" />
              <circle cx="12" cy="9" r="2.5" />
            </svg>
            {lieu}
          </div>
        ) : null}
        <div style={{ display: 'flex', gap: 5, marginTop: 8 }}>
          {special ? (
            <span
              style={{
                fontSize: 11,
                fontWeight: 500,
                padding: '2px 8px',
                borderRadius: 'var(--r-pill)',
                background: 'var(--c-violet-soft)',
                color: 'var(--c-violet)',
              }}
            >
              Spéciale
            </span>
          ) : (
            <span
              style={{
                fontSize: 11,
                fontWeight: 500,
                padding: '2px 8px',
                borderRadius: 'var(--r-pill)',
                background: `color-mix(in srgb, ${col} 14%, transparent)`,
                color: col,
              }}
            >
              {cat}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}

export function CalendrierMoisView({
  occurrences,
  moisParam,
  paroisse: _paroisse,
}: CalendrierMoisViewProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [y, m] = moisParam.split('-').map(Number)
  const year = y ?? new Date().getFullYear()
  const month = m ?? new Date().getMonth() + 1
  const moisDate = new Date(year, month - 1, 1)

  // Default selected day = today if in current month, else 1st of month
  const today = new Date()
  const defaultDay =
    today.getFullYear() === year && today.getMonth() + 1 === month
      ? today
      : new Date(year, month - 1, 1)
  const [selectedDay, setSelectedDay] = useState<Date>(defaultDay)

  const grid = useMemo(() => buildMonthGrid(year, month), [year, month])

  const navigateMonth = (dir: 1 | -1) => {
    const newDate = dir === 1 ? addMonths(moisDate, 1) : subMonths(moisDate, 1)
    const newMoisParam = `${String(newDate.getFullYear())}-${String(newDate.getMonth() + 1).padStart(2, '0')}`
    const params = new URLSearchParams(searchParams.toString())
    params.set('mois', newMoisParam)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
    setSelectedDay(new Date(newDate.getFullYear(), newDate.getMonth(), 1))
  }

  const getOccurrencesForDay = (date: Date) =>
    occurrences.filter((o) => o.dateDebut.toDateString() === date.toDateString())

  const selectedOccurrences = getOccurrencesForDay(selectedDay)

  const getDotsForDay = (date: Date): string[] => {
    const dayOccs = getOccurrencesForDay(date)
    const seen = new Set<string>()
    const colors: string[] = []
    for (const occ of dayOccs) {
      const col = getParoisseColor(occ.paroisses)
      if (!seen.has(col)) {
        seen.add(col)
        colors.push(col)
      }
    }
    return colors
  }

  const isSelectedDay = (date: Date) => date.toDateString() === selectedDay.toDateString()

  const selectedDayLabel = format(selectedDay, 'EEEE d MMMM', { locale: fr })
  const selectedDayCount = selectedOccurrences.length

  return (
    <div>
      {/* Navigation mois */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 20px 8px',
        }}
      >
        <button
          onClick={() => {
            navigateMonth(-1)
          }}
          aria-label="Mois précédent"
          style={{
            background: 'transparent',
            border: 'none',
            padding: 6,
            cursor: 'pointer',
            color: 'var(--c-text)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg
            width={18}
            height={18}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m15 6-6 6 6 6" />
          </svg>
        </button>

        <h2
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 20,
            fontWeight: 600,
            lineHeight: 1.1,
            letterSpacing: '-0.02em',
            color: 'var(--c-text)',
            margin: 0,
          }}
        >
          {format(moisDate, 'MMMM yyyy', { locale: fr }).replace(/^./, (c) => c.toUpperCase())}
        </h2>

        <button
          onClick={() => {
            navigateMonth(1)
          }}
          aria-label="Mois suivant"
          style={{
            background: 'transparent',
            border: 'none',
            padding: 6,
            cursor: 'pointer',
            color: 'var(--c-text)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg
            width={18}
            height={18}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m9 6 6 6-6 6" />
          </svg>
        </button>
      </div>

      {/* Jours de la semaine */}
      <div
        role="row"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: 2,
          padding: '0 12px',
          fontSize: 10,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          color: 'var(--c-text-muted)',
        }}
      >
        {JOURS_COURTS.map((d, i) => (
          <div key={String(i)} style={{ textAlign: 'center', padding: '6px 0' }}>
            {d}
          </div>
        ))}
      </div>

      {/* Grille cellules */}
      <div
        role="grid"
        aria-label={`Calendrier de ${format(moisDate, 'MMMM yyyy', { locale: fr })}`}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: 2,
          padding: '0 12px',
        }}
      >
        {grid.flat().map((cell) => {
          const dots = getDotsForDay(cell.date)
          const isSelected = isSelectedDay(cell.date)

          return (
            <button
              key={cell.date.toISOString()}
              role="gridcell"
              aria-label={format(cell.date, 'EEEE d MMMM', { locale: fr })}
              aria-selected={isSelected}
              onClick={() => {
                setSelectedDay(cell.date)
              }}
              style={{
                aspectRatio: '1 / 1.1',
                borderRadius: 'var(--r-2)',
                background: cell.isToday ? 'var(--c-secondary)' : 'transparent',
                border:
                  cell.isCurrentMonth && !cell.isToday ? '1px solid var(--c-divider)' : 'none',
                color: cell.isToday
                  ? '#fff'
                  : cell.isCurrentMonth
                    ? 'var(--c-text)'
                    : 'var(--c-text-faint)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: '6px 0',
                fontSize: 13,
                fontWeight: cell.isToday ? 600 : 500,
                cursor: 'pointer',
                outline: isSelected && !cell.isToday ? `2px solid var(--c-secondary)` : 'none',
                outlineOffset: -2,
                position: 'relative',
              }}
            >
              <span>{cell.date.getDate()}</span>
              <div
                style={{
                  display: 'flex',
                  gap: 2,
                  marginTop: 'auto',
                  marginBottom: 4,
                  alignItems: 'center',
                }}
              >
                {dots.slice(0, 3).map((col, j) => (
                  <span
                    key={String(j)}
                    aria-hidden="true"
                    style={{
                      width: 4,
                      height: 4,
                      borderRadius: 2,
                      background: cell.isToday ? '#fff' : col,
                      flexShrink: 0,
                    }}
                  />
                ))}
                {dots.length > 3 ? (
                  <span
                    aria-hidden="true"
                    style={{
                      fontSize: 8,
                      fontWeight: 600,
                      color: cell.isToday ? '#fff' : 'var(--c-text-muted)',
                      marginLeft: 1,
                      lineHeight: 1,
                    }}
                  >
                    +{dots.length - 3}
                  </span>
                ) : null}
              </div>
            </button>
          )
        })}
      </div>

      {/* Jour sélectionné + événements */}
      <div style={{ padding: '16px 16px 24px' }}>
        <div className="micro">
          {selectedDayLabel.charAt(0).toUpperCase() + selectedDayLabel.slice(1)}
          {' · '}
          {selectedDayCount === 0
            ? 'Aucun événement'
            : `${String(selectedDayCount)} événement${selectedDayCount > 1 ? 's' : ''}`}
        </div>

        {selectedOccurrences.length > 0 ? (
          <div
            style={{
              marginTop: 10,
              borderRadius: 'var(--r-3)',
              border: '1px solid var(--c-border)',
              background: 'var(--c-surface)',
              padding: '0 12px',
              overflow: 'hidden',
            }}
          >
            {selectedOccurrences.map((occ, idx) => (
              <EventRowCompact
                key={`${occ.evenementId}-${String(idx)}`}
                slug={occ.slug}
                id={occ.evenementId}
                heure={format(occ.dateDebut, 'HH:mm')}
                titre={occ.titre}
                lieu={occ.lieu}
                cat={occ.categorie}
                col={getParoisseColor(occ.paroisses)}
                special={occ.categorieSpeciale}
              />
            ))}
          </div>
        ) : (
          <div style={{ marginTop: 10 }}>
            <EmptyCalendrier />
          </div>
        )}
      </div>
    </div>
  )
}
