'use client'

import { format, isToday, isTomorrow } from 'date-fns'
import { fr } from 'date-fns/locale'
import Link from 'next/link'
import { groupOccurrencesByDay } from '@/lib/calendar/group-by-day'
import type { EvenementOccurrence } from '@/lib/calendar/expand-rrule'
import { EmptyCalendrier } from './empty-calendrier'
import { LoadMoreCalendrier } from './load-more-calendrier'

export interface CalendrierAgendaViewProps {
  initialOccurrences: EvenementOccurrence[]
  hasMore: boolean
  paroisse?: string
}

function formatDateHeader(date: Date): string {
  if (isToday(date)) {
    const label = format(date, 'EEEE d MMMM', { locale: fr })
    return `Aujourd'hui · ${label}`
  }
  if (isTomorrow(date)) {
    const label = format(date, 'EEEE d MMMM', { locale: fr })
    return `Demain · ${label}`
  }
  const dayStr = format(date, 'EEEE d MMMM', { locale: fr })
  return dayStr.charAt(0).toUpperCase() + dayStr.slice(1)
}

// Paroisse slug → CSS variable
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

interface EventRowProps {
  slug?: string
  id: string
  heure: string
  titre: string
  lieu?: string
  cat: string
  col: string
  special?: string
}

function EventRow({ slug, id, heure, titre, lieu, cat, col, special }: EventRowProps) {
  return (
    <Link
      href={`/communaute/calendrier/${slug ?? id}`}
      style={{
        display: 'flex',
        gap: 14,
        padding: '12px 0',
        borderBottom: '1px solid var(--c-divider)',
        textDecoration: 'none',
        color: 'inherit',
      }}
    >
      {/* Heure block — left rail with parish-tinted dot + time. Replaces the
          old 3px vertical bar (side-tab anti-pattern). The dot carries parish
          identity without painting a stripe. */}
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

      {/* Contenu */}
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

        {/* One badge at most : prefer Spéciale over category when both apply.
            Avoids the "URGENT · NETTOYAGE" stacked-badge clutter elsewhere. */}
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

export function CalendrierAgendaView({
  initialOccurrences,
  hasMore,
  paroisse,
}: CalendrierAgendaViewProps) {
  if (initialOccurrences.length === 0) {
    return <EmptyCalendrier paroisse={paroisse} />
  }

  const grouped = groupOccurrencesByDay(initialOccurrences)

  return (
    <div>
      <div style={{ padding: '6px 16px 0' }}>
        {grouped.map((group, gi) => (
          <section key={group.dateKey}>
            <div className="micro" style={{ marginTop: gi === 0 ? 8 : 22 }}>
              {formatDateHeader(group.date)}
            </div>
            <div style={{ marginTop: 8 }}>
              {group.occurrences.map((occ, idx) => (
                <EventRow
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
          </section>
        ))}
      </div>

      {hasMore ? (
        <div style={{ padding: '20px 16px 24px' }}>
          <LoadMoreCalendrier
            lastOccurrenceDate={
              initialOccurrences[initialOccurrences.length - 1]?.dateDebut ?? new Date()
            }
            paroisse={paroisse}
          />
        </div>
      ) : null}
    </div>
  )
}
