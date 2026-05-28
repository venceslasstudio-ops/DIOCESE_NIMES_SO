import Link from 'next/link'
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  List,
  MapPin,
  Users,
} from 'lucide-react'
import { ParishChip } from '@/components/ui/parish-chip'
import { CSecH } from '@/components/shell/c-section'
import { CFab } from '@/components/shell/c-fab'
import { CTopBar } from '@/components/shell/c-top-bar'
import type { ParishSlug } from '@/lib/constants/parishes'
import { PARISHES } from '@/lib/constants/parishes'

export const dynamic = 'force-dynamic'

const EVENTS_BY_DAY: Record<number, string[]> = {
  3: ['var(--p-bethleem)', 'var(--p-nde)'],
  7: ['var(--p-stpierre)'],
  10: ['var(--p-bethleem)', 'var(--p-stcesaire)', 'var(--p-caissargues)'],
  11: ['var(--p-bethleem)'],
  14: ['var(--p-nde)'],
  15: ['var(--p-stpierre)', 'var(--p-caissargues)'],
  17: ['var(--p-bethleem)'],
  18: ['var(--p-bethleem)', 'var(--c-or)', 'var(--p-nde)'],
  19: ['var(--c-or)'],
  21: ['var(--p-caissargues)'],
  24: ['var(--p-stpierre)'],
  25: ['var(--p-nde)'],
  26: ['var(--p-stcesaire)'],
  31: ['var(--p-bethleem)', 'var(--p-nde)', 'var(--p-stcesaire)'],
}

type Ev = {
  t: string
  p: ParishSlug
  time: string
  place: string
  reg?: number
}

const SELECTED_DAY_EVENTS: Ev[] = [
  { t: 'Messe quotidienne', p: 'stpierre', time: '07:00', place: 'Saint-Pierre' },
  {
    t: 'Préparation au mariage — session 3',
    p: 'caissargues',
    time: '19:30',
    place: 'Salle paroissiale',
    reg: 12,
  },
  {
    t: 'Veillée de prière des Mères de famille',
    p: 'bethleem',
    time: '20:30',
    place: 'Bethléem',
  },
]

export default function EventsCalendarPage() {
  return (
    <>
      <CTopBar
        back
        title="Événements"
        subtitle="Mai 2026"
        action={
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              aria-label="Vue calendrier"
              style={{
                width: 32,
                height: 32,
                borderRadius: 999,
                background: 'var(--c-sage-soft)',
                border: 'none',
                display: 'grid',
                placeItems: 'center',
                color: 'var(--c-primary)',
              }}
            >
              <CalendarIcon size={14} />
            </button>
            <Link
              href="/contenu/evenements/liste"
              aria-label="Vue liste"
              style={{
                width: 32,
                height: 32,
                borderRadius: 999,
                background: 'transparent',
                border: '1px solid var(--c-border)',
                display: 'grid',
                placeItems: 'center',
                color: 'var(--c-text-muted)',
              }}
            >
              <List size={14} />
            </Link>
          </div>
        }
      />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        {/* Month nav */}
        <div
          style={{
            padding: '4px 16px 12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <button
            aria-label="Mois précédent"
            style={{
              width: 32,
              height: 32,
              borderRadius: 999,
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--c-primary)',
            }}
          >
            <ChevronLeft size={15} />
          </button>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 22,
                fontWeight: 500,
              }}
            >
              Mai
            </span>
            <span
              style={{
                fontFamily: 'var(--ff-display)',
                fontStyle: 'italic',
                fontSize: 18,
                color: 'var(--c-text-muted)',
              }}
            >
              2026
            </span>
          </div>
          <button
            aria-label="Mois suivant"
            style={{
              width: 32,
              height: 32,
              borderRadius: 999,
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--c-primary)',
            }}
          >
            <ChevronRight size={15} />
          </button>
        </div>

        {/* Parish filter chips */}
        <div
          style={{
            padding: '0 14px 12px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">Toutes paroisses</span>
          {(Object.keys(PARISHES) as ParishSlug[]).map((slug) => (
            <ParishChip key={slug} slug={slug} small short />
          ))}
        </div>

        {/* Calendar grid */}
        <div style={{ padding: '0 14px' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: 4,
              marginBottom: 6,
            }}
          >
            {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => (
              <div
                key={i}
                style={{
                  textAlign: 'center',
                  fontSize: 10,
                  fontWeight: 600,
                  color: 'var(--c-text-muted)',
                  letterSpacing: 0.06,
                }}
              >
                {d}
              </div>
            ))}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: 4,
            }}
          >
            {Array.from({ length: 35 }).map((_, i) => {
              const day = i - 3
              const isCur = day >= 1 && day <= 31
              const today = day === 15
              const ev = EVENTS_BY_DAY[day] || []
              return (
                <div
                  key={i}
                  style={{
                    aspectRatio: '1',
                    background: today
                      ? 'var(--c-primary)'
                      : isCur
                        ? 'var(--c-surface)'
                        : 'transparent',
                    color: today ? '#F4EFE7' : isCur ? 'var(--c-text)' : 'var(--c-text-mute2)',
                    borderRadius: 8,
                    border: isCur && !today ? '1px solid var(--c-border)' : 'none',
                    padding: 4,
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: today ? 600 : 500 }}>
                    {isCur ? day : ''}
                  </div>
                  {ev.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        gap: 1.5,
                        marginTop: 'auto',
                        flexWrap: 'wrap',
                      }}
                    >
                      {ev.slice(0, 3).map((c, j) => (
                        <span
                          key={j}
                          style={{
                            width: 4,
                            height: 4,
                            borderRadius: 999,
                            background: today ? '#F4EFE7' : c,
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Selected day */}
        <CSecH title="Jeudi 15 mai" action="3 événements" />
        <div
          style={{
            padding: '0 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {SELECTED_DAY_EVENTS.map((e, i) => {
            const c = PARISHES[e.p].couleur
            return (
              <div key={i} className="surface" style={{ padding: 12, display: 'flex', gap: 12 }}>
                <div
                  style={{
                    width: 4,
                    borderRadius: 4,
                    background: c,
                    alignSelf: 'stretch',
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: 4,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: c,
                        fontFamily: 'var(--ff-mono)',
                      }}
                    >
                      {e.time}
                    </span>
                    <ParishChip slug={e.p} small short />
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      marginBottom: 3,
                      lineHeight: 1.2,
                    }}
                  >
                    {e.t}
                  </div>
                  <div
                    style={{
                      fontSize: 10.5,
                      color: 'var(--c-text-muted)',
                      display: 'flex',
                      gap: 8,
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        gap: 3,
                        alignItems: 'center',
                      }}
                    >
                      <MapPin size={11} />
                      {e.place}
                    </span>
                    {e.reg && (
                      <span
                        style={{
                          display: 'inline-flex',
                          gap: 3,
                          alignItems: 'center',
                        }}
                      >
                        <Users size={11} />
                        {e.reg} inscrits
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div style={{ height: 24 }} />
      </main>

      <CFab label="Événement" href="/contenu/evenements/nouveau" />
    </>
  )
}
