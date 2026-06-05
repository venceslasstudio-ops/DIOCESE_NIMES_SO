'use client'

import { useState } from 'react'
import { format, isToday, isTomorrow } from 'date-fns'
import { fr } from 'date-fns/locale'
import Link from 'next/link'
import { loadMoreEvenements } from '@/app/actions/load-more-evenements'
import { AgendaItemSkeleton } from './agenda-item-skeleton'
import { groupOccurrencesByDay } from '@/lib/calendar/group-by-day'
import type { EvenementOccurrence } from '@/lib/calendar/expand-rrule'

function formatDateHeader(date: Date): string {
  if (isToday(date)) {
    const label = format(date, 'EEE. d MMM', { locale: fr })
    return `Aujourd'hui · ${label}`
  }
  if (isTomorrow(date)) {
    const label = format(date, 'EEE. d MMM', { locale: fr })
    return `Demain · ${label}`
  }
  const dayStr = format(date, 'EEE. d MMM', { locale: fr })
  return dayStr.charAt(0).toUpperCase() + dayStr.slice(1)
}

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

export function LoadMoreCalendrier({
  lastOccurrenceDate,
  paroisse,
}: {
  lastOccurrenceDate: Date
  paroisse?: string
}) {
  const [occurrences, setOccurrences] = useState<EvenementOccurrence[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [cursor, setCursor] = useState(lastOccurrenceDate)

  const loadMore = async () => {
    setIsLoading(true)
    try {
      const res = await loadMoreEvenements({ dateDebut: cursor.toISOString() }, paroisse ?? null)
      if (res.error) {
        console.error('Error loading more events', res.error)
        return
      }
      if (res.occurrences.length > 0) {
        setOccurrences((prev) => [...prev, ...res.occurrences])
        setCursor(res.occurrences[res.occurrences.length - 1]?.dateDebut ?? cursor)
      }
      setHasMore(res.hasMore)
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }

  const grouped = groupOccurrencesByDay(occurrences)

  return (
    <div style={{ width: '100%' }}>
      {/* Already-loaded extra occurrences */}
      {grouped.length > 0 ? (
        <div style={{ padding: '0 16px' }}>
          {grouped.map((group, gi) => (
            <section key={group.dateKey}>
              <div className="micro" style={{ marginTop: gi === 0 ? 0 : 22 }}>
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
      ) : null}

      {isLoading ? (
        <div style={{ padding: '0 16px', marginTop: 16 }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <AgendaItemSkeleton key={String(i)} />
          ))}
        </div>
      ) : null}

      {hasMore && !isLoading ? (
        <div style={{ padding: '20px 16px 24px' }}>
          <button
            onClick={() => void loadMore()}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              width: '100%',
              padding: '12px 16px',
              borderRadius: 'var(--r-3)',
              border: '1px solid var(--c-border)',
              background: 'var(--c-surface)',
              color: 'var(--c-text)',
              fontSize: 14,
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            <svg
              width={16}
              height={16}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 4v6h-6M4 20v-6h6M20 10a8 8 0 0 0-14-4M4 14a8 8 0 0 0 14 4" />
            </svg>
            Charger 30 jours de plus
          </button>
        </div>
      ) : null}

      {!hasMore && occurrences.length > 0 ? (
        <p
          style={{
            textAlign: 'center',
            fontSize: 12,
            color: 'var(--c-text-faint)',
            padding: '8px 16px 24px',
          }}
        >
          Tous les événements ont été chargés.
        </p>
      ) : null}
    </div>
  )
}
